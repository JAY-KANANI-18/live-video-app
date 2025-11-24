import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useActiveCalls } from '../../hooks/useVideoCall';
import { VideoCall } from '../../services/videoCallService';

export default function VideoCallsScreen({ navigation }: any) {
  const { calls, loading, refresh } = useActiveCalls();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const handleJoinCall = (call: VideoCall) => {
    navigation.navigate('VideoCallRoom', { callId: call.id });
  };

  const handleStartCall = () => {
    Alert.alert(
      'Start New Call',
      'Choose call type',
      [
        {
          text: 'One-on-One',
          onPress: () => navigation.navigate('StartCall', { type: 'ONE_ON_ONE' }),
        },
        {
          text: 'Group Call',
          onPress: () => navigation.navigate('StartCall', { type: 'GROUP' }),
        },
        {
          text: 'Broadcast',
          onPress: () => navigation.navigate('StartCall', { type: 'BROADCAST' }),
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const renderCallItem = ({ item }: { item: VideoCall }) => {
    const participantCount = item.participants.filter(p => p.status === 'JOINED').length;
    const isActive = item.status === 'ACTIVE';

    return (
      <TouchableOpacity
        style={styles.callItem}
        onPress={() => handleJoinCall(item)}
        activeOpacity={0.7}
      >
        <View style={styles.callInfo}>
          <View style={styles.callHeader}>
            <Text style={styles.callTitle}>
              {item.title || `${item.callType.replace('_', ' ')} Call`}
            </Text>
            <View style={[
              styles.statusBadge,
              { backgroundColor: isActive ? '#10b981' : '#6b7280' }
            ]}>
              <Text style={styles.statusText}>
                {item.status}
              </Text>
            </View>
          </View>

          <Text style={styles.hostName}>
            Host: {item.host.username}
          </Text>

          <View style={styles.callMeta}>
            <Text style={styles.metaText}>
              👥 {participantCount}/{item.maxParticipants} participants
            </Text>
            <Text style={styles.metaText}>
              📹 {item.callType}
            </Text>
          </View>

          {item.description && (
            <Text style={styles.description} numberOfLines={2}>
              {item.description}
            </Text>
          )}
        </View>

        <View style={styles.joinButton}>
          <Text style={styles.joinButtonText}>Join</Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading && calls.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Loading active calls...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Video Calls</Text>
        <TouchableOpacity
          style={styles.startButton}
          onPress={handleStartCall}
        >
          <Text style={styles.startButtonText}>+ Start Call</Text>
        </TouchableOpacity>
      </View>

      {calls.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📹</Text>
          <Text style={styles.emptyTitle}>No Active Calls</Text>
          <Text style={styles.emptyText}>
            Start a new call or wait for someone to invite you
          </Text>
          <TouchableOpacity
            style={styles.emptyButton}
            onPress={handleStartCall}
          >
            <Text style={styles.emptyButtonText}>Start Your First Call</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={calls}
          renderItem={renderCallItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={['#3b82f6']}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6b7280',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  startButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  startButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  listContent: {
    padding: 16,
  },
  callItem: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  callInfo: {
    flex: 1,
  },
  callHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  callTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  hostName: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  callMeta: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  metaText: {
    fontSize: 12,
    color: '#6b7280',
  },
  description: {
    fontSize: 14,
    color: '#4b5563',
    marginTop: 4,
  },
  joinButton: {
    backgroundColor: '#10b981',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  joinButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  emptyButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  emptyButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});
