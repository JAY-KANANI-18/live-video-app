import prisma from '../config/prisma';
import { zegoService, ZegoService } from './zegoService';
import { websocketService } from './websocketService';
import {
  VideoCallType,
  VideoCallStatus,
  ParticipantRole,
  ParticipantStatus,
} from '@prisma/client';

interface CreateCallParams {
  hostId: string;
  callType: VideoCallType;
  title?: string;
  description?: string;
  scheduledAt?: Date;
  maxParticipants?: number;
  invitedUserIds?: string[];
}

interface JoinCallParams {
  userId: string;
  videoCallId: string;
  role?: ParticipantRole;
  displayName?: string;
}

export class VideoCallService {
  /**
   * Create a new video call room
   */
  async createCall(params: CreateCallParams) {
    const zegoRoomId = ZegoService.generateRoomId();

    // Create video call
    const videoCall = await prisma.videoCall.create({
      data: {
        zegoRoomId,
        callType: params.callType,
        hostId: params.hostId,
        title: params.title,
        description: params.description,
        scheduledAt: params.scheduledAt,
        maxParticipants: params.maxParticipants || 50,
        status: params.scheduledAt ? VideoCallStatus.SCHEDULED : VideoCallStatus.ACTIVE,
        startedAt: params.scheduledAt ? undefined : new Date(),
      },
      include: {
        host: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
          },
        },
      },
    });

    // Add host as participant
    await prisma.videoCallParticipant.create({
      data: {
        videoCallId: videoCall.id,
        userId: params.hostId,
        role: ParticipantRole.HOST,
        status: ParticipantStatus.JOINED,
        joinedAt: new Date(),
      },
    });

    // Invite users if specified
    if (params.invitedUserIds && params.invitedUserIds.length > 0) {
      await this.inviteParticipants(videoCall.id, params.invitedUserIds);
    }

    // Generate token for host
    const hostToken = zegoService.generateToken(
      params.hostId,
      zegoRoomId,
      86400, // 24 hours
      true // Can publish
    );

    return {
      videoCall,
      token: hostToken,
      zegoAppId: zegoService.getAppId(),
      zegoRoomId,
    };
  }

  /**
   * Join an existing video call
   */
  async joinCall(params: JoinCallParams) {
    const { userId, videoCallId, role = ParticipantRole.VIEWER, displayName } = params;

    // Check if call exists and is active
    const videoCall = await prisma.videoCall.findUnique({
      where: { id: videoCallId },
      include: {
        participants: true,
      },
    });

    if (!videoCall) {
      throw new Error('Video call not found');
    }

    if (videoCall.status === VideoCallStatus.ENDED) {
      throw new Error('Video call has ended');
    }

    if (videoCall.status === VideoCallStatus.CANCELLED) {
      throw new Error('Video call was cancelled');
    }

    // Check if max participants reached
    const activeParticipants = videoCall.participants.filter(
      (p) => p.status === ParticipantStatus.JOINED
    );
    if (activeParticipants.length >= videoCall.maxParticipants) {
      throw new Error('Maximum participants reached');
    }

    // Start call if it's scheduled and first participant joins
    if (videoCall.status === VideoCallStatus.SCHEDULED) {
      await prisma.videoCall.update({
        where: { id: videoCallId },
        data: {
          status: VideoCallStatus.ACTIVE,
          startedAt: new Date(),
        },
      });
    }

    // Check if user is already a participant
    let participant = await prisma.videoCallParticipant.findUnique({
      where: {
        videoCallId_userId: {
          videoCallId,
          userId,
        },
      },
    });

    if (participant) {
      // Update existing participant
      participant = await prisma.videoCallParticipant.update({
        where: { id: participant.id },
        data: {
          status: ParticipantStatus.JOINED,
          joinedAt: new Date(),
          displayName: displayName || participant.displayName,
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatar: true,
            },
          },
        },
      });
    } else {
      // Create new participant
      participant = await prisma.videoCallParticipant.create({
        data: {
          videoCallId,
          userId,
          role,
          status: ParticipantStatus.JOINED,
          joinedAt: new Date(),
          displayName,
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatar: true,
            },
          },
        },
      });
    }

    // Determine if user can publish (host, co-host, or in 1:1 call)
    const canPublish =
      role === ParticipantRole.HOST ||
      role === ParticipantRole.CO_HOST ||
      videoCall.callType === VideoCallType.ONE_ON_ONE;

    // Generate token
    const token = zegoService.generateToken(
      userId,
      videoCall.zegoRoomId,
      86400,
      canPublish
    );

    return {
      videoCall: {
        ...videoCall,
        participants: undefined, // Remove to avoid large payload
      },
      participant,
      token,
      zegoAppId: zegoService.getAppId(),
      zegoRoomId: videoCall.zegoRoomId,
      canPublish,
    };

    // Notify via WebSocket that user joined
    websocketService.notifyParticipantJoined(videoCallId, participant);

    return result;
  }

  /**
   * Leave a video call
   */
  async leaveCall(videoCallId: string, userId: string) {
    const participant = await prisma.videoCallParticipant.findUnique({
      where: {
        videoCallId_userId: {
          videoCallId,
          userId,
        },
      },
    });

    if (!participant) {
      throw new Error('Participant not found');
    }

    // Calculate duration
    const duration = participant.joinedAt
      ? Math.floor((Date.now() - participant.joinedAt.getTime()) / 1000)
      : 0;

    // Update participant status
    await prisma.videoCallParticipant.update({
      where: { id: participant.id },
      data: {
        status: ParticipantStatus.LEFT,
        leftAt: new Date(),
        duration,
      },
    });

    // Notify via WebSocket that user left
    websocketService.notifyParticipantLeft(videoCallId, userId, duration);

    // Check if host left
    if (participant.role === ParticipantRole.HOST) {
      await this.handleHostLeft(videoCallId);
    }

    return { success: true, duration };
  }

  /**
   * End a video call
   */
  async endCall(videoCallId: string, userId: string) {
    const videoCall = await prisma.videoCall.findUnique({
      where: { id: videoCallId },
      include: {
        participants: true,
      },
    });

    if (!videoCall) {
      throw new Error('Video call not found');
    }

    // Only host can end call
    if (videoCall.hostId !== userId) {
      throw new Error('Only host can end the call');
    }

    // Calculate total duration
    const duration = videoCall.startedAt
      ? Math.floor((Date.now() - videoCall.startedAt.getTime()) / 1000)
      : 0;

    // Update call status
    await prisma.videoCall.update({
      where: { id: videoCallId },
      data: {
        status: VideoCallStatus.ENDED,
        endedAt: new Date(),
        duration,
      },
    });

    // Update all participants who haven't left
    await prisma.videoCallParticipant.updateMany({
      where: {
        videoCallId,
        status: ParticipantStatus.JOINED,
      },
      data: {
        status: ParticipantStatus.LEFT,
        leftAt: new Date(),
      },
    });

    // Notify all participants via WebSocket
    websocketService.notifyCallEnded(videoCallId, 'Host ended the call');

    return { success: true, duration };
  }

  /**
   * Get video call details
   */
  async getCall(videoCallId: string, userId: string) {
    const videoCall = await prisma.videoCall.findUnique({
      where: { id: videoCallId },
      include: {
        host: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
          },
        },
        participants: {
          where: {
            status: ParticipantStatus.JOINED,
          },
          include: {
            user: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatar: true,
              },
            },
          },
          orderBy: {
            joinedAt: 'asc',
          },
        },
      },
    });

    if (!videoCall) {
      throw new Error('Video call not found');
    }

    // Check if user is participant
    const userParticipant = videoCall.participants.find((p) => p.userId === userId);

    return {
      videoCall,
      isParticipant: !!userParticipant,
      userRole: userParticipant?.role,
    };
  }

  /**
   * List active calls
   */
  async listActiveCalls(userId?: string, filters?: { callType?: VideoCallType }) {
    const where: any = {
      status: VideoCallStatus.ACTIVE,
    };

    if (filters?.callType) {
      where.callType = filters.callType;
    }

    if (userId) {
      where.participants = {
        some: {
          userId,
          status: ParticipantStatus.JOINED,
        },
      };
    }

    return prisma.videoCall.findMany({
      where,
      include: {
        host: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
          },
        },
        _count: {
          select: {
            participants: {
              where: {
                status: ParticipantStatus.JOINED,
              },
            },
          },
        },
      },
      orderBy: {
        startedAt: 'desc',
      },
      take: 50,
    });
  }

  /**
   * Update participant media state
   */
  async updateParticipantMedia(
    videoCallId: string,
    userId: string,
    updates: {
      isMuted?: boolean;
      isVideoOff?: boolean;
      isHandRaised?: boolean;
      zegoStreamId?: string;
    }
  ) {
    const participant = await prisma.videoCallParticipant.findUnique({
      where: {
        videoCallId_userId: {
          videoCallId,
          userId,
        },
      },
    });

    if (!participant) {
      throw new Error('Participant not found');
    }

    if (participant.status !== ParticipantStatus.JOINED) {
      throw new Error('Participant is not in the call');
    }

    const updated = await prisma.videoCallParticipant.update({
      where: { id: participant.id },
      data: updates,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
          },
        },
      },
    });

    return updated;
  }

  /**
   * Kick participant from call (host/co-host only)
   */
  async kickParticipant(videoCallId: string, targetUserId: string, kickedBy: string) {
    // Verify kicker has permission
    const kicker = await prisma.videoCallParticipant.findUnique({
      where: {
        videoCallId_userId: {
          videoCallId,
          userId: kickedBy,
        },
      },
    });

    if (!kicker || (kicker.role !== ParticipantRole.HOST && kicker.role !== ParticipantRole.CO_HOST)) {
      throw new Error('Only host or co-host can kick participants');
    }

    // Update target participant
    const participant = await prisma.videoCallParticipant.findUnique({
      where: {
        videoCallId_userId: {
          videoCallId,
          userId: targetUserId,
        },
      },
    });

    if (!participant) {
      throw new Error('Participant not found');
    }

    // Can't kick the host
    if (participant.role === ParticipantRole.HOST) {
      throw new Error('Cannot kick the host');
    }

    const duration = participant.joinedAt
      ? Math.floor((Date.now() - participant.joinedAt.getTime()) / 1000)
      : 0;

    await prisma.videoCallParticipant.update({
      where: { id: participant.id },
      data: {
        status: ParticipantStatus.KICKED,
        leftAt: new Date(),
        duration,
      },
    });

    return { success: true };
  }

  /**
   * Promote participant to co-host
   */
  async promoteToCoHost(videoCallId: string, targetUserId: string, promotedBy: string) {
    // Verify promoter is host
    const promoter = await prisma.videoCallParticipant.findUnique({
      where: {
        videoCallId_userId: {
          videoCallId,
          userId: promotedBy,
        },
      },
    });

    if (!promoter || promoter.role !== ParticipantRole.HOST) {
      throw new Error('Only host can promote to co-host');
    }

    // Update target participant
    await prisma.videoCallParticipant.update({
      where: {
        videoCallId_userId: {
          videoCallId,
          userId: targetUserId,
        },
      },
      data: {
        role: ParticipantRole.CO_HOST,
      },
    });

    // Re-generate token with publish permissions
    const videoCall = await prisma.videoCall.findUnique({
      where: { id: videoCallId },
    });

    if (!videoCall) {
      throw new Error('Video call not found');
    }

    const newToken = zegoService.generateToken(
      targetUserId,
      videoCall.zegoRoomId,
      86400,
      true // Can now publish
    );

    return { success: true, token: newToken };
  }

  /**
   * Send in-call message
   */
  async sendCallMessage(videoCallId: string, senderId: string, content: string, type: string = 'text', metadata?: any) {
    // Verify sender is in call
    const participant = await prisma.videoCallParticipant.findUnique({
      where: {
        videoCallId_userId: {
          videoCallId,
          userId: senderId,
        },
      },
    });

    if (!participant || participant.status !== ParticipantStatus.JOINED) {
      throw new Error('Only active participants can send messages');
    }

    const message = await prisma.callMessage.create({
      data: {
        videoCallId,
        senderId,
        content,
        type,
        metadata,
      },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
          },
        },
      },
    });

    return message;
  }

  /**
   * Get call messages
   */
  async getCallMessages(videoCallId: string, limit: number = 50) {
    return prisma.callMessage.findMany({
      where: { videoCallId },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatar: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
    });
  }

  /**
   * Invite participants to a call
   */
  private async inviteParticipants(videoCallId: string, userIds: string[]) {
    const participants = userIds.map((userId) => ({
      videoCallId,
      userId,
      role: ParticipantRole.VIEWER,
      status: ParticipantStatus.INVITED,
    }));

    await prisma.videoCallParticipant.createMany({
      data: participants,
      skipDuplicates: true,
    });
  }

  /**
   * Handle host leaving (transfer host role or end call)
   */
  private async handleHostLeft(videoCallId: string) {
    // Find another co-host or oldest participant to become host
    const newHost = await prisma.videoCallParticipant.findFirst({
      where: {
        videoCallId,
        status: ParticipantStatus.JOINED,
        OR: [
          { role: ParticipantRole.CO_HOST },
          { role: ParticipantRole.VIEWER },
        ],
      },
      orderBy: [
        { role: 'asc' }, // Co-host first
        { joinedAt: 'asc' }, // Then oldest participant
      ],
    });

    if (newHost) {
      // Transfer host role
      await prisma.videoCallParticipant.update({
        where: { id: newHost.id },
        data: { role: ParticipantRole.HOST },
      });

      await prisma.videoCall.update({
        where: { id: videoCallId },
        data: { hostId: newHost.userId },
      });
    } else {
      // No participants left, end call
      const duration = await this.calculateCallDuration(videoCallId);
      await prisma.videoCall.update({
        where: { id: videoCallId },
        data: {
          status: VideoCallStatus.ENDED,
          endedAt: new Date(),
          duration,
        },
      });
    }
  }

  /**
   * Calculate call duration
   */
  private async calculateCallDuration(videoCallId: string): Promise<number> {
    const videoCall = await prisma.videoCall.findUnique({
      where: { id: videoCallId },
    });

    if (!videoCall || !videoCall.startedAt) {
      return 0;
    }

    return Math.floor((Date.now() - videoCall.startedAt.getTime()) / 1000);
  }
}

export const videoCallService = new VideoCallService();
