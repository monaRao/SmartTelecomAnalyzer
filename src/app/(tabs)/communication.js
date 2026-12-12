import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  Alert
} from 'react-native';
import { router } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../../config/firebase';
import { COLORS } from '../../constants/theme';
import {
  getOtherUsers,
  getOrCreateDirectChat,
  subscribeToUserChats
} from '../../services/chatService';

const SAMPLE_CHATS = [
  {
    id: 'demo-1',
    name: 'Ali Raza',
    lastMessage: '4G LTE signal strength is -82 dBm near sector B.',
    time: '02:15 PM',
    unread: 2,
    online: true,
    isDemo: true
  },
  {
    id: 'demo-2',
    name: 'Usman Tariq',
    lastMessage: 'Did you check the latency spike on Wi-Fi?',
    time: '12:40 PM',
    unread: 0,
    online: true,
    isDemo: true
  },
  {
    id: 'demo-3',
    name: 'Ayesha Khan',
    lastMessage: 'SIM security audit notes uploaded.',
    time: 'Yesterday',
    unread: 0,
    online: false,
    isDemo: true
  },
  {
    id: 'demo-4',
    name: 'Bilal Ahmed',
    lastMessage: 'Ready for the FYP demo testing.',
    time: 'Yesterday',
    unread: 1,
    online: false,
    isDemo: true
  }
];

function formatTime(timestamp) {
  if (!timestamp?.toDate) return '';
  const date = timestamp.toDate();
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function Communication() {
  const [currentUser, setCurrentUser] = useState(auth.currentUser);
  const [chats, setChats] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [openingUid, setOpeningUid] = useState(null);

  const loadDirectory = useCallback(async (uid) => {
    if (!uid) return;
    try {
      const list = await getOtherUsers(uid);
      setUsers(list);
    } catch (error) {
      console.log('Users load error:', error.code, error.message);
    }
  }, []);

  useEffect(() => {
    let unsubscribeChats = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);

      if (unsubscribeChats) {
        unsubscribeChats();
        unsubscribeChats = null;
      }

      if (!user) {
        setChats([]);
        setUsers([]);
        setLoading(false);
        return;
      }

      await loadDirectory(user.uid);

      unsubscribeChats = subscribeToUserChats(
        user.uid,
        (items) => {
          const sorted = [...items].sort((a, b) => {
            const tA = a.updatedAt?.toMillis ? a.updatedAt.toMillis() : 0;
            const tB = b.updatedAt?.toMillis ? b.updatedAt.toMillis() : 0;
            return tB - tA;
          });
          setChats(sorted);
          setLoading(false);
        },
        (error) => {
          console.log('Chats subscribe error:', error.code, error.message);
          setLoading(false);
        }
      );
    });

    return () => {
      if (unsubscribeChats) unsubscribeChats();
      unsubscribeAuth();
    };
  }, [loadDirectory]);

  async function handleRefresh() {
    if (!currentUser) return;
    setRefreshing(true);
    await loadDirectory(currentUser.uid);
    setRefreshing(false);
  }

  async function handleStartChat(otherUser) {
    if (!currentUser || openingUid) return;
    setOpeningUid(otherUser.uid);
    try {
      const chatId = await getOrCreateDirectChat(currentUser, otherUser);
      router.push({
        pathname: '/chat/[chatId]',
        params: {
          chatId,
          peerName: otherUser.name,
          peerUid: otherUser.uid
        }
      });
    } catch (error) {
      console.log('Start chat error:', error.code, error.message);
      Alert.alert('Error', 'Chat room open nahi ho saka.');
    } finally {
      setOpeningUid(null);
    }
  }

  function openExistingChat(chatItem) {
    if (chatItem.isDemo) {
      Alert.alert(
        'Demo Chat',
        'Real-time chat test karne ke liye upar Available Users mein kisi real user par tap karein (ya doosra account sign up karein).'
      );
      return;
    }

    const otherUid =
      chatItem.participants?.find((id) => id !== currentUser?.uid) || '';
    const peerName =
      chatItem.participantNames?.[otherUid] || 'Telecom User';

    router.push({
      pathname: '/chat/[chatId]',
      params: {
        chatId: chatItem.id,
        peerName,
        peerUid: otherUid
      }
    });
  }

  const displayChats = chats.length > 0 ? chats : SAMPLE_CHATS;

  function renderChatItem({ item }) {
    const isDemo = Boolean(item.isDemo);
    const otherUid = !isDemo
      ? item.participants?.find((id) => id !== currentUser?.uid) || ''
      : '';
    const peerName = isDemo
      ? item.name
      : item.participantNames?.[otherUid] || 'Telecom User';
    const lastMsg = isDemo
      ? item.lastMessage
      : item.lastMessage || 'No messages yet';
    const timeLabel = isDemo
      ? item.time
      : formatTime(item.lastMessageAt || item.updatedAt);

    return (
      <Pressable
        style={styles.chatCard}
        onPress={() => openExistingChat(item)}
      >
        <View style={styles.avatarWrapper}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {peerName.charAt(0).toUpperCase()}
            </Text>
          </View>
          {item.online && <View style={styles.onlineDot} />}
        </View>

        <View style={styles.chatInfo}>
          <View style={styles.topRow}>
            <Text style={styles.name} numberOfLines={1}>
              {peerName}
            </Text>
            <Text style={styles.time}>{timeLabel}</Text>
          </View>

          <View style={styles.bottomRow}>
            <Text style={styles.lastMessage} numberOfLines={1}>
              {lastMsg}
            </Text>

            {!isDemo && item.unread > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.unread}</Text>
              </View>
            )}
          </View>
        </View>
      </Pressable>
    );
  }

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Communication</Text>
        <Text style={styles.subtitle}>
          Team & network status messaging
        </Text>
      </View>

      <View style={styles.usersSection}>
        <Text style={styles.sectionTitle}>Available Users</Text>
        {users.length === 0 ? (
          <Text style={styles.emptyUsersText}>
            Abhi koi doosra registered user nahi mila. Real chat ke liye ek aur account bana kar test karein.
          </Text>
        ) : (
          <FlatList
            horizontal
            data={users}
            keyExtractor={(item) => item.uid}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.usersRow}
            renderItem={({ item }) => (
              <Pressable
                style={styles.userChip}
                onPress={() => handleStartChat(item)}
                disabled={openingUid === item.uid}
              >
                <View style={styles.smallAvatar}>
                  <Text style={styles.smallAvatarText}>
                    {(item.name || 'U').charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.userChipName} numberOfLines={1}>
                  {item.name}
                </Text>
              </Pressable>
            )}
          />
        )}
      </View>

      <FlatList
        data={displayChats}
        keyExtractor={(item) => item.id}
        renderItem={renderChatItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingTop: 45
  },
  centerContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center'
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border
  },
  title: {
    color: COLORS.white,
    fontSize: 25,
    fontWeight: 'bold'
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 4
  },
  usersSection: {
    paddingTop: 12,
    paddingBottom: 4
  },
  sectionTitle: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: 'bold',
    paddingHorizontal: 20,
    marginBottom: 8
  },
  emptyUsersText: {
    color: COLORS.muted,
    fontSize: 12,
    paddingHorizontal: 20,
    marginBottom: 6
  },
  usersRow: {
    paddingHorizontal: 16,
    gap: 10
  },
  userChip: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    width: 96
  },
  smallAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6
  },
  smallAvatarText: {
    color: COLORS.primary,
    fontWeight: 'bold',
    fontSize: 15
  },
  userChipName: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600'
  },
  listContent: {
    padding: 16
  },
  chatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12
  },
  avatarWrapper: {
    position: 'relative',
    marginRight: 14
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center'
  },
  avatarText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: 'bold'
  },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: COLORS.success,
    borderWidth: 2,
    borderColor: COLORS.card
  },
  chatInfo: {
    flex: 1
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5
  },
  name: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold'
  },
  time: {
    color: COLORS.muted,
    fontSize: 12
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  lastMessage: {
    color: COLORS.text,
    fontSize: 13,
    flex: 1,
    marginRight: 10
  },
  badge: {
    backgroundColor: COLORS.primary,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6
  },
  badgeText: {
    color: COLORS.background,
    fontSize: 12,
    fontWeight: 'bold'
  }
});