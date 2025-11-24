import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ActivityIndicator, View, Text } from 'react-native';

// Import screens
import LoginScreen from './src/screens/auth/LoginScreen';
import SignupScreen from './src/screens/auth/SignupScreen';
import ProfileScreen from './src/screens/profile/ProfileScreen';
import JoinAgencyScreen from './src/screens/agency/JoinAgencyScreen';
import AgencyScreen from './src/screens/agency/AgencyScreen';
import WalletScreen from './src/screens/wallet/WalletScreen';
import TopupScreen from './src/screens/wallet/TopupScreen';
import SendGiftScreen from './src/screens/wallet/SendGiftScreen';
import TransactionsScreen from './src/screens/wallet/TransactionsScreen';
import ChatListScreen from './src/screens/chat/ChatListScreen';
import ChatRoomScreen from './src/screens/chat/ChatRoomScreen';
import VideoCallsScreen from './src/screens/video/VideoCallsScreen';
import VideoCallRoomScreen from './src/screens/video/VideoCallRoomScreen';
import StartCallScreen from './src/screens/video/StartCallScreen';

// Import store
import { useAuthStore } from './src/store/authStore';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Auth Stack (Login/Signup)
function AuthStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen 
        name="Signup" 
        component={SignupScreen}
        options={{ headerShown: true, title: 'Sign Up' }}
      />
    </Stack.Navigator>
  );
}

// Bottom Tab Navigator
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#3b82f6',
        tabBarInactiveTintColor: '#6b7280',
        tabBarStyle: {
          paddingBottom: 8,
          paddingTop: 8,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen 
        name="ChatTab" 
        component={ChatListScreen}
        options={{
          title: 'Messages',
          tabBarLabel: 'Chat',
          tabBarIcon: ({ color }) => (
            <Text style={{ fontSize: 24 }}>💬</Text>
          ),
        }}
      />
      <Tab.Screen 
        name="CallsTab" 
        component={VideoCallsScreen}
        options={{
          title: 'Video Calls',
          tabBarLabel: 'Calls',
          tabBarIcon: ({ color }) => (
            <Text style={{ fontSize: 24 }}>📹</Text>
          ),
        }}
      />
      <Tab.Screen 
        name="ProfileTab" 
        component={ProfileScreen}
        options={{
          title: 'Profile',
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color }) => (
            <Text style={{ fontSize: 24 }}>👤</Text>
          ),
        }}
      />
      <Tab.Screen 
        name="WalletTab" 
        component={WalletScreen}
        options={{
          title: 'Wallet',
          tabBarLabel: 'Wallet',
          tabBarIcon: ({ color }) => (
            <Text style={{ fontSize: 24 }}>💎</Text>
          ),
        }}
      />
    </Tab.Navigator>
  );
}

// Main App Stack (After Login)
function MainStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen 
        name="MainTabs" 
        component={MainTabs}
        options={{ headerShown: false }}
      />
      <Stack.Screen 
        name="ChatRoom" 
        component={ChatRoomScreen}
        options={{ headerShown: true }}
      />
      <Stack.Screen 
        name="VideoCallRoom" 
        component={VideoCallRoomScreen}
        options={{ 
          title: 'Video Call',
          headerShown: false,
        }}
      />
      <Stack.Screen 
        name="StartCall" 
        component={StartCallScreen}
        options={{ title: 'Start Video Call' }}
      />
      <Stack.Screen 
        name="Topup" 
        component={TopupScreen}
        options={{ title: 'Top Up Diamonds' }}
      />
      <Stack.Screen 
        name="SendGift" 
        component={SendGiftScreen}
        options={{ title: 'Send Gift' }}
      />
      <Stack.Screen 
        name="Transactions" 
        component={TransactionsScreen}
        options={{ title: 'Transaction History' }}
      />
      <Stack.Screen 
        name="JoinAgency" 
        component={JoinAgencyScreen}
        options={{ title: 'Join Agency' }}
      />
      <Stack.Screen 
        name="Agency" 
        component={AgencyScreen}
        options={{ title: 'My Agency' }}
      />
    </Stack.Navigator>
  );
}

export default function App() {
  const { isAuthenticated, isLoading, loadStoredUser } = useAuthStore();
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    // Load stored user on app start
    const initAuth = async () => {
      await loadStoredUser();
      setInitializing(false);
    };

    initAuth();
  }, []);

  // Show loading screen while checking auth
  if (initializing || isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar style="auto" />
      {isAuthenticated ? <MainStack /> : <AuthStack />}
    </NavigationContainer>
  );
}
