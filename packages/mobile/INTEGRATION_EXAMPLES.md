# 🎯 Video Call Integration Examples

## Quick Call Button in Chat

Add to any screen to enable quick video calls:

```tsx
import QuickCallButton from '../components/QuickCallButton';

// In your component:
<QuickCallButton 
  userId="user-id-here" 
  userName="John Doe"
  variant="icon"  // or "button"
/>
```

### Example 1: Add to Chat Header

```tsx
// In ChatRoomScreen.tsx
import QuickCallButton from '../../components/QuickCallButton';

navigation.setOptions({
  headerRight: () => (
    <QuickCallButton 
      userId={otherUserId} 
      userName={otherUserName}
      variant="icon"
    />
  ),
});
```

### Example 2: Add to User Profile

```tsx
// In ProfileScreen.tsx
<View style={styles.actions}>
  <QuickCallButton 
    userId={user.id} 
    userName={user.username}
    variant="button"
  />
</View>
```

### Example 3: Add to Chat List Items

```tsx
// In ChatListScreen.tsx
const renderChatItem = ({ item }) => (
  <View style={styles.chatItem}>
    <TouchableOpacity onPress={() => openChat(item)}>
      {/* Chat info */}
    </TouchableOpacity>
    
    <QuickCallButton 
      userId={item.otherUser.id} 
      userName={item.otherUser.username}
      variant="icon"
    />
  </View>
);
```

## WebSocket Integration

Listen for incoming call invitations:

```tsx
import { useEffect } from 'react';
import { Alert } from 'react-native';
import { socketService } from '../services/socketService';

useEffect(() => {
  // Listen for call invitations
  socketService.on('video_call:invitation', (data) => {
    const { videoCall, inviter } = data;
    
    Alert.alert(
      'Incoming Video Call',
      `${inviter.username} is calling you`,
      [
        {
          text: 'Decline',
          style: 'cancel',
        },
        {
          text: 'Join',
          onPress: () => {
            navigation.navigate('VideoCallRoom', {
              callId: videoCall.id,
            });
          },
        },
      ]
    );
  });

  return () => {
    socketService.off('video_call:invitation');
  };
}, []);
```

## Custom Call Types

### Conference Call

```tsx
const startConference = async () => {
  const response = await videoCallService.createCall({
    callType: 'CONFERENCE',
    title: 'Team Meeting',
    description: 'Weekly sync',
    maxParticipants: 50,
    invitedUserIds: ['user1', 'user2', 'user3'],
  });
  
  navigation.navigate('VideoCallRoom', {
    callId: response.videoCall.id,
  });
};
```

### Live Broadcast

```tsx
const startBroadcast = async () => {
  const response = await videoCallService.createCall({
    callType: 'BROADCAST',
    title: 'Live Stream',
    description: 'Going live now!',
    maxParticipants: 1000,
  });
  
  navigation.navigate('VideoCallRoom', {
    callId: response.videoCall.id,
  });
};
```

## Using Hooks

### useVideoCall Hook

```tsx
import { useVideoCall } from '../hooks/useVideoCall';

function MyCallScreen({ callId }) {
  const {
    call,
    loading,
    joinCall,
    leaveCall,
    endCall,
    updateMediaState,
  } = useVideoCall(callId);

  // Join call
  const handleJoin = async () => {
    const response = await joinCall('My Display Name', 'SPEAKER');
    if (response) {
      console.log('Joined!', response.token, response.zegoAppId);
    }
  };

  // Toggle mute
  const toggleMute = () => {
    updateMediaState({ isMuted: !isMuted });
  };

  // Leave call
  const handleLeave = () => {
    leaveCall();
    navigation.goBack();
  };

  return (
    <View>
      <Text>Call: {call?.title}</Text>
      <Text>Participants: {call?.participants.length}</Text>
      <Button title="Join" onPress={handleJoin} />
      <Button title="Leave" onPress={handleLeave} />
    </View>
  );
}
```

### useActiveCalls Hook

```tsx
import { useActiveCalls } from '../hooks/useVideoCall';

function CallsListScreen() {
  const { calls, loading, refresh, quickCall } = useActiveCalls();

  // Start quick call
  const handleQuickCall = async (userId: string) => {
    const response = await quickCall(userId);
    if (response) {
      navigation.navigate('VideoCallRoom', {
        callId: response.videoCall.id,
      });
    }
  };

  return (
    <FlatList
      data={calls}
      refreshing={loading}
      onRefresh={refresh}
      renderItem={({ item }) => (
        <CallItem call={item} onJoin={() => joinCall(item.id)} />
      )}
    />
  );
}
```

## Media Controls

```tsx
import { useState } from 'react';
import { videoCallService } from '../services/videoCallService';

function MediaControls({ callId }) {
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);

  const toggleMute = async () => {
    const newState = !isMuted;
    setIsMuted(newState);
    await videoCallService.updateMediaState(callId, {
      isMuted: newState,
    });
  };

  const toggleVideo = async () => {
    const newState = !isVideoOff;
    setIsVideoOff(newState);
    await videoCallService.updateMediaState(callId, {
      isVideoOff: newState,
    });
  };

  return (
    <View style={styles.controls}>
      <IconButton
        icon={isMuted ? '🔇' : '🎤'}
        onPress={toggleMute}
        active={isMuted}
      />
      <IconButton
        icon={isVideoOff ? '📷' : '📹'}
        onPress={toggleVideo}
        active={isVideoOff}
      />
    </View>
  );
}
```

## In-Call Messaging

```tsx
const sendMessage = async () => {
  await videoCallService.sendMessage(
    callId,
    'Hello everyone!',
    'text'
  );
};

const loadMessages = async () => {
  const messages = await videoCallService.getMessages(callId, 50);
  setMessages(messages);
};
```

## Error Handling

```tsx
import { Alert } from 'react-native';

const joinCallSafely = async (callId: string) => {
  try {
    const response = await videoCallService.joinCall(callId);
    return response;
  } catch (error: any) {
    const errorMsg = error.response?.data?.error || 'Failed to join call';
    
    if (errorMsg.includes('full')) {
      Alert.alert('Call Full', 'This call has reached maximum capacity');
    } else if (errorMsg.includes('ended')) {
      Alert.alert('Call Ended', 'This call has already ended');
    } else {
      Alert.alert('Error', errorMsg);
    }
    
    return null;
  }
};
```

## Navigation Examples

### From Chat to Call

```tsx
// ChatRoomScreen.tsx
const startVideoCall = async () => {
  const response = await videoCallService.quickCall(otherUserId);
  if (response) {
    navigation.navigate('VideoCallRoom', {
      callId: response.videoCall.id,
    });
  }
};
```

### From Profile to Call

```tsx
// ProfileScreen.tsx or OtherUserProfileScreen.tsx
const callUser = () => {
  navigation.navigate('StartCall', {
    type: 'ONE_ON_ONE',
    prefilledUserId: user.id,
  });
};
```

### From Notification to Call

```tsx
// Handle push notification
const handleNotification = (notification: any) => {
  if (notification.data.type === 'video_call_invitation') {
    navigation.navigate('VideoCallRoom', {
      callId: notification.data.callId,
    });
  }
};
```

## Complete Example: Chat with Video Call

```tsx
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import QuickCallButton from '../components/QuickCallButton';

export default function ChatRoomScreen({ route, navigation }) {
  const { roomId, otherUser } = route.params;

  // Set header with call button
  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerTitle: otherUser.username,
      headerRight: () => (
        <View style={{ marginRight: 16 }}>
          <QuickCallButton
            userId={otherUser.id}
            userName={otherUser.username}
            variant="icon"
          />
        </View>
      ),
    });
  }, [navigation, otherUser]);

  return (
    <View style={{ flex: 1 }}>
      {/* Chat messages */}
      <Text>Chat with {otherUser.username}</Text>
      
      {/* Alternative: Button in chat UI */}
      <View style={styles.callPrompt}>
        <Text>Want to switch to video?</Text>
        <QuickCallButton
          userId={otherUser.id}
          userName={otherUser.username}
          variant="button"
        />
      </View>
    </View>
  );
}
```

## Testing Checklist

- [ ] Can create different call types (1-on-1, group, broadcast)
- [ ] Can join existing calls
- [ ] Can leave calls gracefully
- [ ] Media controls work (mute, video off)
- [ ] Participant list updates in real-time
- [ ] Quick call button works from chat
- [ ] Incoming call alerts appear
- [ ] Call ends when host leaves
- [ ] Error messages are clear
- [ ] UI is responsive and smooth

## Next Steps

1. Uncomment ZegoUIKitPrebuiltCall in `VideoCallRoomScreen.tsx`
2. Test full video/audio with real devices
3. Add push notifications for incoming calls
4. Implement call history
5. Add screen sharing support
6. Add beauty filters and effects
7. Implement recording functionality
