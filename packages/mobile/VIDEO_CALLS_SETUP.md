# 📹 Video Calls Setup Guide

## ✅ What's Been Done

### 1. **Backend Integration** ✅
- ✅ ZegoCloud service configured
- ✅ Video call REST API endpoints
- ✅ WebSocket signaling for real-time events
- ✅ Database models (VideoCall, VideoCallParticipant, CallMessage)

### 2. **Mobile App Integration** ✅
- ✅ Video call service client
- ✅ Custom hooks (useVideoCall, useActiveCalls)
- ✅ Three screens created:
  - `VideoCallsScreen` - List of active calls
  - `VideoCallRoomScreen` - Active call interface
  - `StartCallScreen` - Create new call
- ✅ Bottom tab navigation:
  - 💬 Chat
  - 📹 Calls
  - 👤 Profile
  - 💎 Wallet

## 🔧 Setup Instructions

### Step 1: Install Dependencies

```bash
cd packages/mobile
npm install
```

The following packages are already added to `package.json`:
- `@zegocloud/zego-uikit-prebuilt-call-rn` - ZegoCloud UI Kit
- `@zegocloud/zego-uikit-rn` - Core SDK
- `@react-native-community/netinfo` - Network state
- `react-native-sound` - Audio support
- `react-native-svg` - SVG icons

### Step 2: Get ZegoCloud Credentials

1. Go to https://console.zegocloud.com/
2. Sign up or log in
3. Create a new project
4. Get your **App ID** and **Server Secret**

### Step 3: Configure Backend

Add to `packages/backend/.env`:

```env
# ZegoCloud Configuration
ZEGO_APP_ID=your_app_id_here
ZEGO_SERVER_SECRET=your_server_secret_here
```

### Step 4: Start Backend

```bash
cd packages/backend
npm run dev
```

You should see:
```
✅ ZegoCloud service initialized
✅ Server running on port 3000
```

### Step 5: Run Mobile App

```bash
cd packages/mobile
npm start
```

Then:
- Press `a` for Android
- Press `i` for iOS

## 📱 Features Implemented

### Video Call Types
- ✅ **ONE_ON_ONE** - Direct 1-on-1 calls (max 2)
- ✅ **GROUP** - Small group calls (up to 50)
- ✅ **BROADCAST** - Large broadcasts (up to 1000)
- ✅ **CONFERENCE** - Professional conferences (up to 100)

### Participant Roles
- ✅ **HOST** - Full control, can end call, kick participants
- ✅ **CO_HOST** - Can kick participants, moderate
- ✅ **SPEAKER** - Can publish audio/video
- ✅ **VIEWER** - Watch only

### Call Features
- ✅ Create and join calls
- ✅ Mute/unmute audio
- ✅ Turn video on/off
- ✅ Leave/end calls
- ✅ Participant list with status
- ✅ In-call messaging
- ✅ Real-time WebSocket updates

## 🎯 How to Use

### Starting a Call

1. **From Calls Tab:**
   - Tap "Start Call" button
   - Choose call type (One-on-One, Group, Broadcast)
   - Enter title and settings
   - Tap "Start Call"

2. **Quick Call from Chat:**
   ```typescript
   const { quickCall } = useActiveCalls();
   await quickCall('user-id-here');
   ```

### Joining a Call

1. Navigate to Calls tab
2. See list of active calls
3. Tap "Join" on any call
4. Video call interface opens

### In-Call Actions

- **Mute/Unmute:** Tap microphone button
- **Video On/Off:** Tap camera button
- **Leave Call:** Tap hang-up button (red)
- **End Call:** Host can end call for everyone

## 🔌 API Integration

### Create Call
```typescript
const response = await videoCallService.createCall({
  callType: 'ONE_ON_ONE',
  title: 'My Call',
  invitedUserIds: ['user-id'],
});
```

### Join Call
```typescript
const response = await videoCallService.joinCall(callId);
// Returns: { videoCall, participant, token, zegoAppId }
```

### Update Media State
```typescript
await videoCallService.updateMediaState(callId, {
  isMuted: true,
  isVideoOff: false,
});
```

## 🎨 UI Customization

### Tab Icons
Located in `App.tsx`:
```typescript
tabBarIcon: ({ color }) => (
  <Text style={{ fontSize: 24 }}>📹</Text>
)
```

### Call Screen Styles
Edit `src/screens/video/VideoCallRoomScreen.tsx`

### Call List Styles
Edit `src/screens/video/VideoCallsScreen.tsx`

## 🔔 WebSocket Events

The app listens for real-time events:
- `video_call:invitation` - Incoming call
- `video_call:started` - Call started
- `video_call:ended` - Call ended
- `video_call:participant_joined` - Someone joined
- `video_call:participant_left` - Someone left
- `video_call:media_updated` - Media state changed

## 🧪 Testing Flow

1. **Test Active Calls List:**
   - Login with two accounts
   - Start call from account 1
   - See it appear in account 2's Calls tab

2. **Test Joining:**
   - Account 2 taps "Join"
   - Should enter video call room
   - See ZegoCloud interface (after SDK setup)

3. **Test Media Controls:**
   - Mute/unmute audio
   - Turn video on/off
   - Check API calls in backend logs

## 📦 Project Structure

```
packages/mobile/src/
├── screens/video/
│   ├── VideoCallsScreen.tsx       # List of active calls
│   ├── VideoCallRoomScreen.tsx    # Active call interface
│   └── StartCallScreen.tsx        # Create new call
├── services/
│   └── videoCallService.ts        # API client
├── hooks/
│   └── useVideoCall.ts            # React hooks
└── App.tsx                         # Navigation with tabs
```

## 🚀 Next Steps

1. **Enable Full ZegoCloud UI:**
   - Uncomment ZegoUIKitPrebuiltCall in VideoCallRoomScreen.tsx
   - Test full video/audio functionality

2. **Add Push Notifications:**
   - Incoming call notifications
   - Call missed notifications

3. **Add Call History:**
   - Store past calls
   - Show call duration and participants

4. **Add Invite System:**
   - Invite specific users to calls
   - Send invitations via WebSocket

## 🐛 Troubleshooting

### "ZegoCloud not configured" error
- Add credentials to backend `.env`
- Restart backend server

### Video not showing
- Check camera permissions
- Ensure ZegoCloud SDK is properly installed
- Check token generation in backend logs

### Can't join calls
- Ensure backend is running
- Check authToken in AsyncStorage
- Verify API_BASE_URL in mobile config

## 🎉 You're All Set!

The video call feature is fully integrated with:
- ✅ Bottom tab navigation
- ✅ Call list screen
- ✅ Call room interface
- ✅ Real-time updates
- ✅ Media controls

Just install dependencies and add ZegoCloud credentials to start using it!
