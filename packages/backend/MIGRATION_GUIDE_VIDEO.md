# 🎥 Video Calls Migration Guide

## Prerequisites

1. **ZegoCloud Account**: Sign up at https://www.zegocloud.com/
2. **PostgreSQL**: Running instance
3. **Redis**: Running instance

---

## Step 1: Get ZegoCloud Credentials

1. Go to https://console.zegocloud.com/
2. Create a new project or use existing
3. Copy your **App ID** and **Server Secret**
4. Add to `.env`:

```env
ZEGO_APP_ID=1234567890
ZEGO_SERVER_SECRET=your_64_char_hex_string
```

---

## Step 2: Run Database Migration

```bash
cd packages/backend

# Generate Prisma client with new models
npx prisma generate

# Create and run migration
npx prisma migrate dev --name add-video-calls

# Verify migration
npx prisma studio
```

**Expected Models:**
- ✅ VideoCall
- ✅ VideoCallParticipant  
- ✅ CallMessage

---

## Step 3: Install Dependencies (if needed)

```bash
npm install ws@8.18.0
npm install --save-dev @types/ws@8.5.13
```

---

## Step 4: Start Backend

```bash
npm run dev
```

**Expected Output:**
```
✓ Database connected
✓ Redis connected
✓ WebSocket server running on /ws
✓ Server running on port 3000
✓ ZegoCloud service initialized
```

---

## Step 5: Test Video Call Endpoints

### Create a Call
```bash
curl -X POST http://localhost:3000/api/v1/video/calls \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "callType": "ONE_ON_ONE",
    "title": "Test Call"
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "videoCall": { "id": "...", "zegoRoomId": "room_..." },
    "token": "base64_zego_token",
    "zegoAppId": 1234567890,
    "zegoRoomId": "room_123_abc"
  }
}
```

### Join a Call
```bash
curl -X POST http://localhost:3000/api/v1/video/calls/CALL_ID/join \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{}'
```

### List Active Calls
```bash
curl -X GET http://localhost:3000/api/v1/video/calls/active \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## Step 6: Test WebSocket Signaling

### Connect to WebSocket
```bash
wscat -c "ws://localhost:3000/ws?token=YOUR_JWT_TOKEN"
```

### Send Call Invite
```json
{
  "type": "callInvite",
  "payload": {
    "targetUserId": "user_xyz",
    "videoCallId": "call_abc",
    "callType": "ONE_ON_ONE",
    "title": "Test Call"
  }
}
```

### Accept Call
```json
{
  "type": "callAccept",
  "payload": {
    "videoCallId": "call_abc",
    "fromUserId": "user_xyz"
  }
}
```

---

## Troubleshooting

### Error: "ZEGO_APP_ID must be set"
- Check `.env` file exists
- Verify environment variables are loaded
- Restart server after changing `.env`

### Error: "VideoCallType is not exported"
- Run `npx prisma generate` 
- Restart TypeScript server in IDE
- Check `node_modules/.prisma/client` exists

### Error: "Table 'VideoCall' doesn't exist"
- Run migration: `npx prisma migrate dev`
- Check database connection in `.env`
- Verify PostgreSQL is running

### WebSocket not connecting
- Check Redis is running
- Verify JWT token is valid
- Check firewall/network settings

---

## Next Steps

1. ✅ Backend video API running
2. ⏭️ Install ZegoCloud SDK in mobile
3. ⏭️ Create video call UI screens
4. ⏭️ Test end-to-end video calls

---

**Status:** Backend Complete ✅  
**Next:** Mobile Implementation 📱
