import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Image
} from 'react-native';
import { router } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../../config/firebase';
import { COLORS } from '../../constants/theme';
import {
  getOtherUsers,
  getOrCreateDirectChat,
  subscribeToUserChats,
  subscribeToUsersDirectory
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

const DARK_THEME = {
  bg: '#050C17',
  headerBg: '#071120',
  chipBg: '#091729',
  chipBorder: '#1E3F66',
  cardBg: '#071426',
  cardBorder: '#1A385C',
  accentBorder: '#38BDF8',
  logHighlight: '#5EEAD4',
  timeText: '#93C5FD',
  subText: '#94A3B8',
  bodyText: '#E2E8F0'
};

const AVATAR_PALETTES = [
  { bg: '#0C2E4A', ring: '#38BDF8', text: '#F0F9FF' },
  { bg: '#0B333B', ring: '#2DD4BF', text: '#F0FDFA' },
  { bg: '#17274D', ring: '#818CF8', text: '#EEF2FF' },
  { bg: '#0A2B45', ring: '#60A5FA', text: '#EFF6FF' }
];

function getAvatarStyle(seed = '') {
  let sum = 0;
  for (let i = 0; i < seed.length; i += 1) {
    sum += seed.charCodeAt(i);
  }
  return AVATAR_PALETTES[sum % AVATAR_PALETTES.length];
}

function formatTime(timestamp) {
  if (!timestamp?.toDate) return '';
  const date = timestamp.toDate();
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function Communication() {
  const [currentUser, setCurrentUser] = useState(auth.currentUser);
  const [chats, setChats] = useState([]);
  const [users, setUsers] = useState([]);
  const [userPhotos, setUserPhotos] = useState({});
  const [userNames, setUserNames] = useState({});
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
    let unsubscribeDirectory = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);

      if (unsubscribeChats) {
        unsubscribeChats();
        unsubscribeChats = null;
      }
      if (unsubscribeDirectory) {
        unsubscribeDirectory();
        unsubscribeDirectory = null;
      }

      if (!user) {
        setChats([]);
        setUsers([]);
        setUserPhotos({});
        setUserNames({});
        setLoading(false);
        return;
      }

      unsubscribeDirectory = subscribeToUsersDirectory(
        ({ photoMap, nameMap, users: allUsers }) => {
          setUserPhotos(photoMap);
          setUserNames(nameMap);
          setUsers(allUsers.filter((u) => u.uid !== user.uid));
        },
        async (error) => {
          console.log('Directory subscribe error:', error.code, error.message);
          await loadDirectory(user.uid);
        }
      );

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
      if (unsubscribeDirectory) unsubscribeDirectory();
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
    const liveName = userNames[otherUser.uid] || otherUser.name;
    const livePhoto = userPhotos[otherUser.uid] || otherUser.photoURL || '';

    try {
      const chatId = await getOrCreateDirectChat(currentUser, {
        ...otherUser,
        name: liveName
      });
      router.push({
        pathname: '/chat/[chatId]',
        params: {
          chatId,
          peerName: liveName,
          peerUid: otherUser.uid,
          peerPhoto: livePhoto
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
      userNames[otherUid] ||
      chatItem.participantNames?.[otherUid] ||
      'Telecom User';
    const peerPhoto = userPhotos[otherUid] || '';

    router.push({
      pathname: '/chat/[chatId]',
      params: {
        chatId: chatItem.id,
        peerName,
        peerUid: otherUid,
        peerPhoto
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
      : userNames[otherUid] ||
        item.participantNames?.[otherUid] ||
        'Telecom User';
    const peerPhoto = !isDemo ? userPhotos[otherUid] || '' : '';
    const lastMsg = isDemo
      ? item.lastMessage
      : item.lastMessage || 'No messages yet';
    const timeLabel = isDemo
      ? item.time
      : formatTime(item.lastMessageAt || item.updatedAt);

    const palette = getAvatarStyle(peerName);
    const isSharedLog =
      typeof lastMsg === 'string' &&
      (lastMsg.includes('Log:') || lastMsg.includes('📊'));

    return (
      <Pressable
        style={({ pressed }) => [
          styles.chatCard,
          pressed && styles.cardPressed
        ]}
        onPress={() => openExistingChat(item)}
      >
        <View style={styles.avatarWrapper}>
          <View
            style={[
              styles.avatar,
              {
                backgroundColor: palette.bg,
                borderColor: palette.ring
              }
            ]}
          >
            {peerPhoto ? (
              <Image source={{ uri: peerPhoto }} style={styles.avatarImage} />
            ) : (
              <Text style={[styles.avatarText, { color: palette.text }]}>
                {peerName.charAt(0).toUpperCase()}
              </Text>
            )}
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
            <Text
              style={[
                styles.lastMessage,
                isSharedLog && styles.logPreviewText
              ]}
              numberOfLines={1}
            >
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
        <ActivityIndicator size="large" color={COLORS.primary || '#38BDF8'} />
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
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Available Users</Text>
          <Text style={styles.sectionCount}>{users.length}</Text>
        </View>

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
            renderItem={({ item }) => {
              const liveName = userNames[item.uid] || item.name || 'User';
              const livePhoto = userPhotos[item.uid] || item.photoURL || '';
              const palette = getAvatarStyle(liveName || item.uid);

              return (
                <Pressable
                  style={({ pressed }) => [
                    styles.userChip,
                    pressed && styles.cardPressed
                  ]}
                  onPress={() =>
                    handleStartChat({ ...item, name: liveName, photoURL: livePhoto })
                  }
                  disabled={openingUid === item.uid}
                >
                  <View
                    style={[
                      styles.smallAvatar,
                      {
                        backgroundColor: palette.bg,
                        borderColor: palette.ring
                      }
                    ]}
                  >
                    {livePhoto ? (
                      <Image source={{ uri: livePhoto }} style={styles.avatarImage} />
                    ) : (
                      <Text
                        style={[styles.smallAvatarText, { color: palette.text }]}
                      >
                        {liveName.charAt(0).toUpperCase()}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.userChipName} numberOfLines={1}>
                    {liveName}
                  </Text>
                </Pressable>
              );
            }}
          />
        )}
      </View>

      <View style={styles.chatsSectionHeader}>
        <Text style={styles.sectionTitle}>Recent Chats</Text>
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
            tintColor={COLORS.primary || '#38BDF8'}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK_THEME.bg,
    paddingTop: 44
  },
  centerContainer: {
    flex: 1,
    backgroundColor: DARK_THEME.bg,
    justifyContent: 'center',
    alignItems: 'center'
  },
  header: {
    backgroundColor: DARK_THEME.headerBg,
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: DARK_THEME.cardBorder
  },
  title: {
    color: '#F8FAFC',
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: 0.2
  },
  subtitle: {
    color: DARK_THEME.subText,
    fontSize: 12.5,
    marginTop: 3
  },
  usersSection: {
    paddingTop: 12,
    paddingBottom: 6
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginBottom: 8
  },
  chatsSectionHeader: {
    paddingHorizontal: 18,
    paddingTop: 4,
    marginBottom: 2
  },
  sectionTitle: {
    color: '#F1F5F9',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3
  },
  sectionCount: {
    color: DARK_THEME.timeText,
    fontSize: 12,
    fontWeight: '700'
  },
  emptyUsersText: {
    color: DARK_THEME.subText,
    fontSize: 12,
    paddingHorizontal: 18,
    marginBottom: 6,
    lineHeight: 17
  },
  usersRow: {
    paddingHorizontal: 16,
    gap: 8
  },
  userChip: {
    backgroundColor: DARK_THEME.chipBg,
    borderWidth: 1,
    borderColor: DARK_THEME.chipBorder,
    borderRadius: 13,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: 'center',
    width: 84
  },
  smallAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
    overflow: 'hidden'
  },
  smallAvatarText: {
    fontWeight: '800',
    fontSize: 14
  },
  userChipName: {
    color: '#F8FAFC',
    fontSize: 11.5,
    fontWeight: '700',
    textAlign: 'center'
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 24
  },
  chatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DARK_THEME.cardBg,
    borderWidth: 1,
    borderColor: DARK_THEME.cardBorder,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 13,
    marginBottom: 9
  },
  cardPressed: {
    opacity: 0.86,
    borderColor: DARK_THEME.accentBorder,
    transform: [{ scale: 0.99 }]
  },
  avatarWrapper: {
    position: 'relative',
    marginRight: 12
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden'
  },
  avatarImage: {
    width: '100%',
    height: '100%'
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800'
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: COLORS.success || '#4ADE80',
    borderWidth: 2,
    borderColor: DARK_THEME.cardBg
  },
  chatInfo: {
    flex: 1
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3
  },
  name: {
    color: '#F8FAFC',
    fontSize: 14.5,
    fontWeight: '700',
    flex: 1,
    marginRight: 8
  },
  time: {
    color: DARK_THEME.timeText,
    fontSize: 11,
    fontWeight: '600'
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  lastMessage: {
    color: DARK_THEME.bodyText,
    fontSize: 12.5,
    flex: 1,
    marginRight: 8
  },
  logPreviewText: {
    color: DARK_THEME.logHighlight,
    fontWeight: '600'
  },
  badge: {
    backgroundColor: COLORS.primary || '#38BDF8',
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6
  },
  badgeText: {
    color: DARK_THEME.bg,
    fontSize: 11,
    fontWeight: '800'
  }
});