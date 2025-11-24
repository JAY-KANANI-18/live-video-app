import crypto from 'crypto';

interface ZegoTokenConfig {
  appId: number;
  serverSecret: string;
}

interface ZegoTokenPayload {
  app_id: number;
  room_id: string;
  user_id: string;
  privilege: {
    1: number; // Login privilege (1 = allowed)
    2: number; // Publish stream privilege (1 = allowed)
  };
  stream_id_list: null | string[];
}

/**
 * ZegoCloud Token Generation Service
 * Generates authentication tokens for video calls using ZegoCloud
 */
export class ZegoService {
  private appId: number;
  private serverSecret: string;

  constructor() {
    const appId = process.env.ZEGO_APP_ID;
    const serverSecret = process.env.ZEGO_SERVER_SECRET;

    if (!appId || !serverSecret) {
      console.warn('⚠️  ZegoCloud: ZEGO_APP_ID and ZEGO_SERVER_SECRET not set. Video calls will not work.');
      console.warn('   Get credentials from: https://console.zegocloud.com/');
      // Set dummy values to allow server to start
      this.appId = 0;
      this.serverSecret = '';
      return;
    }

    this.appId = parseInt(appId, 10);
    this.serverSecret = serverSecret;
    console.log('✅ ZegoCloud service initialized');
  }

  /**
   * @param userId - User ID
   * @param roomId - Room ID
   * @param ttl - Token time to live in seconds (default: 24 hours)
   * @param canPublish - Whether user can publish streams (default: true)
   */
  generateToken(userId: string, roomId: string, ttl: number = 86400, canPublish: boolean = true): string {
    if (this.appId === 0) {
      throw new Error('ZegoCloud not configured. Please set ZEGO_APP_ID and ZEGO_SERVER_SECRET in .env');
    }
    try {
      const effectiveTime = Math.floor(Date.now() / 1000);
      const expireTime = effectiveTime + ttl;

      // Create payload
      const payload: ZegoTokenPayload = {
        app_id: this.appId,
        room_id: roomId,
        user_id: userId,
        privilege: {
          1: 1, // Login privilege
          2: canPublish ? 1 : 0, // Publish privilege
        },
        stream_id_list: null,
      };

      // Create token data
      const tokenData = {
        ver: 1,
        expired: expireTime,
        nonce: Math.floor(Math.random() * 2147483647),
        payload: JSON.stringify(payload),
      };

      // Generate signature
      const signature = this.generateSignature(tokenData);

      // Encode token
      const token = this.encodeToken(tokenData, signature);

      return token;
    } catch (error) {
      console.error('Error generating Zego token:', error);
      throw new Error('Failed to generate Zego token');
    }
  }

  /**
   * Generate HMAC-SHA256 signature
   */
  private generateSignature(tokenData: any): string {
    const content = JSON.stringify(tokenData);
    const hmac = crypto.createHmac('sha256', this.serverSecret);
    hmac.update(content);
    return hmac.digest('hex');
  }

  /**
   * Encode token to base64
   */
  private encodeToken(tokenData: any, signature: string): string {
    const data = {
      ...tokenData,
      signature,
    };
    const jsonString = JSON.stringify(data);
    return Buffer.from(jsonString).toString('base64');
  }

  /**
   * Generate token for multiple participants (batch)
   */
  generateBatchTokens(
    participants: Array<{ userId: string; canPublish: boolean }>,
    roomId: string,
    ttl: number = 86400
  ): Map<string, string> {
    const tokens = new Map<string, string>();

    for (const participant of participants) {
      const token = this.generateToken(
        participant.userId,
        roomId,
        ttl,
        participant.canPublish
      );
      tokens.set(participant.userId, token);
    }

    return tokens;
  }

  /**
   * Validate ZegoCloud configuration
   */
  validateConfig(): boolean {
    return !!(this.appId && this.serverSecret);
  }

  /**
   * Get ZegoCloud App ID (for client-side)
   */
  getAppId(): number {
    return this.appId;
  }

  /**
   * Generate room ID (unique identifier)
   */
  static generateRoomId(): string {
    return `room_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  }
}

export const zegoService = new ZegoService();
