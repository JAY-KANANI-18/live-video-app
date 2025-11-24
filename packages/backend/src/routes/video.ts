import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { videoCallService } from '../services/videoCallService';
import { VideoCallType, ParticipantRole } from '@prisma/client';

const router = Router();

/**
 * POST /api/v1/video/calls
 * Create a new video call
 */
router.post('/calls', requireAuth, async (req, res) => {
  try {
    const { callType, title, description, scheduledAt, maxParticipants, invitedUserIds } =
      req.body;

    // Validate call type
    if (!Object.values(VideoCallType).includes(callType)) {
      return res.status(400).json({ error: 'Invalid call type' });
    }

    const result = await videoCallService.createCall({
      hostId: req.user!.userId,
      callType,
      title,
      description,
      scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
      maxParticipants,
      invitedUserIds,
    });

    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Error creating video call:', error);
    res.status(500).json({ error: error.message || 'Failed to create video call' });
  }
});

/**
 * POST /api/v1/video/calls/:id/join
 * Join a video call and get ZegoCloud token
 */
router.post('/calls/:id/join', requireAuth, async (req, res) => {
  try {
    const { id: videoCallId } = req.params;
    const { displayName, role } = req.body;

    const result = await videoCallService.joinCall({
      userId: req.user!.userId,
      videoCallId,
      role: role || ParticipantRole.VIEWER,
      displayName,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Error joining video call:', error);
    const statusCode = error.message.includes('not found') ? 404 : 400;
    res.status(statusCode).json({ error: error.message || 'Failed to join video call' });
  }
});

/**
 * POST /api/v1/video/calls/:id/leave
 * Leave a video call
 */
router.post('/calls/:id/leave', requireAuth, async (req, res) => {
  try {
    const { id: videoCallId } = req.params;

    const result = await videoCallService.leaveCall(videoCallId, req.user!.userId);

    res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Error leaving video call:', error);
    res.status(400).json({ error: error.message || 'Failed to leave video call' });
  }
});

/**
 * DELETE /api/v1/video/calls/:id
 * End a video call (host only)
 */
router.delete('/calls/:id', requireAuth, async (req, res) => {
  try {
    const { id: videoCallId } = req.params;

    const result = await videoCallService.endCall(videoCallId, req.user!.userId);

    res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Error ending video call:', error);
    const statusCode = error.message.includes('Only host') ? 403 : 400;
    res.status(statusCode).json({ error: error.message || 'Failed to end video call' });
  }
});

/**
 * GET /api/v1/video/calls/active
 * List active video calls
 * NOTE: This route must come BEFORE /calls/:id to avoid "active" being treated as an ID
 */
router.get('/calls/active', requireAuth, async (req, res) => {
  try {
    const { myCallsOnly, callType } = req.query;

    const userId = myCallsOnly === 'true' ? req.user!.userId : undefined;
    const filters = callType ? { callType: callType as VideoCallType } : undefined;

    const calls = await videoCallService.listActiveCalls(userId, filters);

    res.json({
      success: true,
      data: calls,
    });
  } catch (error: any) {
    console.error('Error listing video calls:', error);
    res.status(500).json({ error: 'Failed to list video calls' });
  }
});

/**
 * GET /api/v1/video/calls/:id
 * Get video call details and participants
 */
router.get('/calls/:id', requireAuth, async (req, res) => {
  try {
    const { id: videoCallId } = req.params;

    const result = await videoCallService.getCall(videoCallId, req.user!.userId);

    res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Error getting video call:', error);
    const statusCode = error.message.includes('not found') ? 404 : 500;
    res.status(statusCode).json({ error: error.message || 'Failed to get video call' });
  }
});

/**
 * PATCH /api/v1/video/calls/:id/media
 * Update participant media state
 */
router.patch('/calls/:id/media', requireAuth, async (req, res) => {
  try {
    const { id: videoCallId } = req.params;
    const { isMuted, isVideoOff, isHandRaised, zegoStreamId } = req.body;

    const updates: any = {};
    if (typeof isMuted === 'boolean') updates.isMuted = isMuted;
    if (typeof isVideoOff === 'boolean') updates.isVideoOff = isVideoOff;
    if (typeof isHandRaised === 'boolean') updates.isHandRaised = isHandRaised;
    if (zegoStreamId) updates.zegoStreamId = zegoStreamId;

    const participant = await videoCallService.updateParticipantMedia(
      videoCallId,
      req.user!.userId,
      updates
    );

    res.json({
      success: true,
      data: participant,
    });
  } catch (error: any) {
    console.error('Error updating media state:', error);
    res.status(400).json({ error: error.message || 'Failed to update media state' });
  }
});

/**
 * POST /api/v1/video/calls/:id/kick
 * Kick a participant (host/co-host only)
 */
router.post('/calls/:id/kick', requireAuth, async (req, res) => {
  try {
    const { id: videoCallId } = req.params;
    const { userId: targetUserId } = req.body;

    if (!targetUserId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const result = await videoCallService.kickParticipant(
      videoCallId,
      targetUserId,
      req.user!.userId
    );

    res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Error kicking participant:', error);
    const statusCode = error.message.includes('Only host') ? 403 : 400;
    res.status(statusCode).json({ error: error.message || 'Failed to kick participant' });
  }
});

/**
 * POST /api/v1/video/calls/:id/promote
 * Promote participant to co-host (host only)
 */
router.post('/calls/:id/promote', requireAuth, async (req, res) => {
  try {
    const { id: videoCallId } = req.params;
    const { userId: targetUserId } = req.body;

    if (!targetUserId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const result = await videoCallService.promoteToCoHost(
      videoCallId,
      targetUserId,
      req.user!.userId
    );

    res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Error promoting participant:', error);
    const statusCode = error.message.includes('Only host') ? 403 : 400;
    res.status(statusCode).json({ error: error.message || 'Failed to promote participant' });
  }
});

/**
 * POST /api/v1/video/calls/:id/messages
 * Send in-call message/chat
 */
router.post('/calls/:id/messages', requireAuth, async (req, res) => {
  try {
    const { id: videoCallId } = req.params;
    const { content, type, metadata } = req.body;

    if (!content) {
      return res.status(400).json({ error: 'content is required' });
    }

    const message = await videoCallService.sendCallMessage(
      videoCallId,
      req.user!.userId,
      content,
      type || 'text',
      metadata
    );

    res.status(201).json({
      success: true,
      data: message,
    });
  } catch (error: any) {
    console.error('Error sending call message:', error);
    res.status(400).json({ error: error.message || 'Failed to send message' });
  }
});

/**
 * GET /api/v1/video/calls/:id/messages
 * Get in-call messages
 */
router.get('/calls/:id/messages', requireAuth, async (req, res) => {
  try {
    const { id: videoCallId } = req.params;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;

    const messages = await videoCallService.getCallMessages(videoCallId, limit);

    res.json({
      success: true,
      data: messages,
    });
  } catch (error: any) {
    console.error('Error getting call messages:', error);
    res.status(500).json({ error: 'Failed to get call messages' });
  }
});

export default router;
