# 🎥 Milestone 4 - Video Calls Integration (IN PROGRESS)

**Feature:** 1:1 + Group Video Calls with ZegoCloud SFU  
**Status:** 🚧 In Progress (30% Complete)  
**Started:** November 6, 2025

---

## ✅ Completed

### **1. Database Schema** ✅
- Added `VideoCallStatus` enum (SCHEDULED, ACTIVE, ENDED, CANCELLED)
- Added `VideoCallType` enum (ONE_ON_ONE, GROUP, PARTY)
- Added `ParticipantRole` enum (HOST, CO_HOST, VIEWER, GUEST)
- Added `ParticipantStatus` enum (INVITED, JOINED, LEFT, KICKED)
- Created `VideoCall` model with ZegoCloud integration
- Created `VideoCallParticipant` model for participant management
- Created `CallMessage` model for in-call chat
- Fixed duplicate `CallParticipant` model conflict

**Models:**
```prisma
VideoCall {
  - zegoRoomId (unique)
  - callType (ONE_ON_ONE, GROUP, PARTY)
  - status, hostId, title, description
  - scheduledAt, startedAt, endedAt, duration
  - maxParticipants (default: 50)
  - isRecording, recordingUrl
  - Relations: host, participants, messages
}

VideoCallParticipant {
  - videoCallId, userId, role, status
  - displayName, joinedAt, leftAt, duration
  - isMuted, isVideoOff, isHandRaised
  - zegoStreamId (for SFU stream tracking)
}

CallMessage {
  - In-call text chat and gifts
  - Synced with WebSocket signaling
}
```

### **2. ZegoCloud Service** ✅
Created `src/services/zegoService.ts`:
- ✅ HMAC-SHA256 token generation
- ✅ Token configuration from env variables
- ✅ Single & batch token generation
- ✅ Configurable TTL (default: 24 hours)
- ✅ Role-based permissions (publish/subscribe)
- ✅ Unique room ID generation

**Key Methods:**
```typescript
- generateToken(userId, roomId, ttl, canPublish)
- generateBatchTokens(participants, roomId)
- validateConfig()
- getAppId()
```

---

## 🚧 In Progress

### **3. Video Call Service** (70% Done)
File: `src/services/videoCallService.ts`

**Implemented:**
- ✅ createCall() - Create video room with ZegoCloud
- ✅ joinCall() - Join with token generation
- ✅ leaveCall() - Leave and track duration
- ✅ endCall() - Host-only room termination
- ✅ getCall() - Get call details + participants
- ✅ listActiveCalls() - List ongoing calls
- ✅ Auto host transfer on host leave
- ⏳ updateParticipantMedia() - Incomplete (mute/video/hand raise)

---

## 📋 TODO (Remaining 70%)

### **4. REST API Endpoints** ❌
File: `src/routes/video.ts` (TO CREATE)

**Endpoints needed:**
```
POST   /api/v1/video/calls            - Create call
POST   /api/v1/video/calls/:id/join   - Join call & get token
POST   /api/v1/video/calls/:id/leave  - Leave call
DELETE /api/v1/video/calls/:id        - End call (host only)
GET    /api/v1/video/calls/:id        - Get call details
GET    /api/v1/video/calls/active     - List active calls
PATCH  /api/v1/video/calls/:id/media  - Update media state
POST   /api/v1/video/calls/:id/invite - Invite participants
```

### **5. WebSocket Signaling** ❌
Add to `src/services/websocketService.ts`:

**Events:**
```
Client → Server:
- callInvite       - Invite user to call
- callAccept       - Accept invitation
- callReject       - Reject invitation
- callMediaUpdate  - Mute/video/hand raise
- callMessage      - Send in-call message

Server → Client:
- callIncoming     - New call invitation
- callStarted      - Call started notification
- callEnded        - Call ended
- participantJoined - User joined
- participantLeft  - User left
- mediaStateChanged - Participant media update
```

### **6. Mobile Implementation** ❌

**Install SDK:**
```bash
npm install zego-express-engine-reactnative@latest
```

**Files to create:**
```
src/services/zegoVideoService.ts   - ZegoCloud SDK wrapper
src/screens/video/VideoCallScreen.tsx - Main video UI
src/screens/video/CallInviteModal.tsx - Invite UI
src/components/video/VideoTile.tsx    - Participant video tile
src/components/video/CallControls.tsx - Mute/video/end buttons
```

**Features:**
- Camera/microphone permissions
- Video rendering (local + remote)
- Audio/video toggle
- Speaker/earpiece toggle
- Beauty filters (ZegoCloud built-in)
- Screen sharing (optional)
- Call quality indicators

### **7. Integration & Testing** ❌
- Test 1:1 call flow
- Test group call (3+ participants)
- Test host transfer
- Test permissions (viewer can't publish)
- Test signaling sync (chat during call)
- Load testing (50 participants)

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────┐
│          Mobile App (React Native)          │
│  ┌─────────────────────────────────────┐   │
│  │   ZegoCloud SDK                     │   │
│  │   - Video/Audio streams (SFU)       │   │
│  │   - Direct to ZegoCloud servers     │   │
│  └─────────────────────────────────────┘   │
│                    ↕                        │
│         WebSocket Signaling                 │
└─────────────────────────────────────────────┘
                     ↕
┌─────────────────────────────────────────────┐
│          Backend Server (Node.js)           │
│  ┌─────────────────────────────────────┐   │
│  │  WebSocket Service                  │   │
│  │  - Call invitations                 │   │
│  │  - Participant join/leave           │   │
│  │  - Media state changes              │   │
│  │  - In-call chat/gifts               │   │
│  └─────────────────────────────────────┘   │
│  ┌─────────────────────────────────────┐   │
│  │  Video Call Service                 │   │
│  │  - Room lifecycle management        │   │
│  │  - Zego token generation            │   │
│  │  - Participant permissions          │   │
│  └─────────────────────────────────────┘   │
│                    ↕                        │
│            PostgreSQL Database              │
└─────────────────────────────────────────────┘
                     ↕
┌─────────────────────────────────────────────┐
│         ZegoCloud (SFU Media Server)        │
│  - WebRTC media routing                     │
│  - Scalable to 1000+ participants           │
│  - Auto NAT traversal (TURN/STUN)          │
│  - CDN for recordings                       │
└─────────────────────────────────────────────┘
```

**Key Benefits:**
- ✅ **Scalable**: ZegoCloud handles media (no server load)
- ✅ **Low Latency**: Direct peer-to-SFU connection
- ✅ **NAT Traversal**: Built-in TURN servers
- ✅ **Bandwidth Efficient**: SFU routes streams efficiently
- ✅ **No Self-Hosting**: Managed infrastructure

---

## 📝 Environment Variables Needed

```env
# ZegoCloud Configuration
ZEGO_APP_ID=your_app_id_here
ZEGO_SERVER_SECRET=your_server_secret_here
```

**Get Credentials:**
1. Sign up at https://www.zegocloud.com/
2. Create new project
3. Copy App ID & Server Secret
4. Add to `.env` file

---

## 🧪 Testing Strategy

### **Phase 1: Backend**
```bash
# Generate Prisma client
npx prisma generate

# Run migration
npx prisma migrate dev --name add-video-calls

# Test token generation
curl -X POST http://localhost:3000/api/v1/video/calls \
  -H "Authorization: Bearer TOKEN" \
  -d '{"callType":"ONE_ON_ONE","title":"Test Call"}'
```

### **Phase 2: Mobile**
1. Install ZegoCloud SDK
2. Test local camera preview
3. Test 1:1 call between 2 devices
4. Test group call (3+ devices)
5. Test mute/unmute, video on/off
6. Test host transfer
7. Test call end

### **Phase 3: Load Testing**
- Simulate 50 participants
- Monitor ZegoCloud bandwidth usage
- Check latency metrics
- Test reconnection scenarios

---

## 📊 Progress Tracker

| Task | Status | Progress |
|------|--------|----------|
| Database Schema | ✅ Complete | 100% |
| ZegoCloud Service | ✅ Complete | 100% |
| Video Call Service | 🚧 In Progress | 70% |
| REST API Endpoints | ❌ Pending | 0% |
| WebSocket Signaling | ❌ Pending | 0% |
| Mobile SDK Setup | ❌ Pending | 0% |
| Video UI Components | ❌ Pending | 0% |
| Integration Testing | ❌ Pending | 0% |

**Overall Progress: 30%**

---

## 🎯 Next Steps

1. ✅ Complete `videoCallService.ts` (updateParticipantMedia method)
2. ⏭️ Create REST API endpoints (`src/routes/video.ts`)
3. ⏭️ Add WebSocket signaling events
4. ⏭️ Install ZegoCloud SDK in mobile
5. ⏭️ Create video call UI screens
6. ⏭️ Test end-to-end video calling

---

**Estimated Time Remaining:** 4-6 hours  
**Target Completion:** End of session

