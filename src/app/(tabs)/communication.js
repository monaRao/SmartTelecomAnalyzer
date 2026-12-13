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
  Platform,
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

const BLUE_THEME = {
  headerBg: '#08182C',
  chipBg: '#0B213B',
  chipBorder: '#1B4965',
  cardBg: '#0D2644',
  cardBorder: '#1E527A',
  logHighlight: '#5EEAD4',
  timeText: '#7DD3FC'
};

const AVATAR_PALETTES = [
  { bg: '#0E3A5D', ring: '#38BDF8', text: '#E0F2FE' },
  { bg: '#0C3B47', ring: '#2DD4BF', text: '#CCFBF1' },
  { bg: '#1D2F5E', ring: '#818CF8', text: '#E0E7FF' },
  { bg: '#0A3652', ring: '#60A5FA', text: '#DBEAFE' }
];

const STYLISH_FONT = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'serif'
});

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
                  onPress={() => handleStartChat({ ...item, name: liveName, photoURL: livePhoto })}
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
    backgroundColor: BLUE_THEME.headerBg,
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: BLUE_THEME.cardBorder
  },
  title: {
    color: COLORS.white,
    fontSize: 27,
    fontFamily: STYLISH_FONT,
    fontWeight: 'bold',
    letterSpacing: 0.4
  },
  subtitle: {
    color: BLUE_THEME.timeText,
    fontSize: 13,
    fontStyle: 'italic',
    marginTop: 4
  },
  usersSection: {
    paddingTop: 12,
    paddingBottom: 4
  },
  sectionTitle: {
    color: COLORS.white,
    fontSize: 15,
    fontFamily: STYLISH_FONT,
    fontWeight: 'bold',
    letterSpacing: 0.3,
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
    backgroundColor: BLUE_THEME.chipBg,
    borderWidth: 1,
    borderColor: BLUE_THEME.chipBorder,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    width: 98
  },
  smallAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    overflow: 'hidden'
  },
  smallAvatarText: {
    fontFamily: STYLISH_FONT,
    fontWeight: 'bold',
    fontSize: 16
  },
  listContent: {
    padding: 16
  },
  chatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BLUE_THEME.cardBg,
    borderWidth: 1,
    borderColor: BLUE_THEME.cardBorder,
    borderRadius: 18,
    padding: 14,
    marginBottom: 12
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }]
  },
  avatarWrapper: {
    position: 'relative',
    marginRight: 14
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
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
    fontFamily: STYLISH_FONT,
    fontSize: 19,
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
    borderColor: BLUE_THEME.cardBg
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
    fontFamily: STYLISH_FONT,
    fontWeight: 'bold',
    letterSpacing: 0.2,
    flex: 1,
    marginRight: 8
  },
  time: {
    color: BLUE_THEME.timeText,
    fontSize: 12,
    fontWeight: '500'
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
  logPreviewText: {
    color: BLUE_THEME.logHighlight,
    fontWeight: '600'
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