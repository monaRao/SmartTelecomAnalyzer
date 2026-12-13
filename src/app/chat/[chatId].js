import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Modal,
  Image
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../../config/firebase';
import { COLORS } from '../../constants/theme';
import {
  subscribeToMessages,
  sendChatMessage,
  markMessagesAsSeen,
  getUserNetworkLogs,
  sendNetworkLogMessage
} from '../../services/chatService';

function formatMessageTime(timestamp) {
  if (!timestamp?.toDate) return '';
  return timestamp
    .toDate()
    .toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatLogDate(timestamp) {
  if (!timestamp?.toDate) return 'Saved Log';
  return timestamp.toDate().toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export default function ChatRoomScreen() {
  const { chatId, peerName, peerUid, peerPhoto } = useLocalSearchParams();
  const currentUser = auth.currentUser;

  const [messages, setMessages] = useState([]);
  const [livePeerPhoto, setLivePeerPhoto] = useState(
    peerPhoto ? String(peerPhoto) : ''
  );
  const [livePeerName, setLivePeerName] = useState(
    peerName ? String(peerName) : 'Chat Room'
  );
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [logModalVisible, setLogModalVisible] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [userLogs, setUserLogs] = useState([]);
  const [sendingLogId, setSendingLogId] = useState(null);

  const listRef = useRef(null);

  useEffect(() => {
    if (!peerUid) return;

    const unsubscribePeer = onSnapshot(
      doc(db, 'users', String(peerUid)),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setLivePeerPhoto(data.photoURL || '');
          if (data.name) setLivePeerName(data.name);
        }
      },
      (err) => {
        console.log('Peer profile subscribe error:', err.code, err.message);
      }
    );

    return unsubscribePeer;
  }, [peerUid]);

  useEffect(() => {
    if (!chatId) {
      setLoading(false);
      return;
    }

    const unsubscribe = subscribeToMessages(
      String(chatId),
      (msgs) => {
        setMessages(msgs);
        setLoading(false);

        const activeUid = auth.currentUser?.uid || currentUser?.uid;
        if (activeUid) {
          markMessagesAsSeen(String(chatId), msgs, activeUid).catch((err) => {
            console.log('Mark seen error:', err.code, err.message);
          });
        }
      },
      (error) => {
        console.log('Messages subscribe error:', error.code, error.message);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [chatId, currentUser?.uid]);

  useEffect(() => {
    if (messages.length > 0 && listRef.current) {
      listRef.current.scrollToEnd({ animated: true });
    }
  }, [messages]);

  async function handleSend() {
    const cleanText = text.trim();
    if (!cleanText || !chatId || sending) return;

    const activeUser = auth.currentUser || currentUser;
    if (!activeUser) {
      Alert.alert('Not Logged In', 'Please login again to send messages.');
      return;
    }

    setSending(true);
    setText('');

    try {
      await sendChatMessage(String(chatId), activeUser, cleanText);
    } catch (error) {
      console.log('Send message error:', error.code, error.message);
      setText(cleanText);
      Alert.alert('Send Failed', 'Message send nahi ho saka.');
    } finally {
      setSending(false);
    }
  }

  async function handleOpenLogModal() {
    const activeUser = auth.currentUser || currentUser;
    if (!activeUser) {
      Alert.alert('Not Logged In', 'Please login again.');
      return;
    }

    setLogModalVisible(true);
    setLogsLoading(true);
    try {
      const items = await getUserNetworkLogs(activeUser.uid);
      setUserLogs(items);
    } catch (error) {
      console.log('Fetch network logs error:', error.code, error.message);
      Alert.alert('Error', 'Firestore network logs load nahi ho sakay.');
    } finally {
      setLogsLoading(false);
    }
  }

  async function handleSelectLog(logItem) {
    if (!chatId || sendingLogId) return;
    const activeUser = auth.currentUser || currentUser;
    if (!activeUser) return;

    setSendingLogId(logItem.id);
    try {
      await sendNetworkLogMessage(String(chatId), activeUser, logItem);
      setLogModalVisible(false);
    } catch (error) {
      console.log('Send log error:', error.code, error.message);
      Alert.alert('Send Failed', 'Network log share nahi ho saka.');
    } finally {
      setSendingLogId(null);
    }
  }

  function isMessageSeenByPeer(item) {
    const seenList = Array.isArray(item.seenBy) ? item.seenBy : [];
    if (peerUid) {
      return seenList.includes(String(peerUid));
    }
    const activeUid = auth.currentUser?.uid || currentUser?.uid;
    return seenList.some((uid) => uid !== activeUid);
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}
    >
      {/* Chat Header */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>

        <View style={styles.headerCenter}>
          <View style={styles.headerAvatar}>
            {livePeerPhoto ? (
              <Image source={{ uri: livePeerPhoto }} style={styles.headerAvatarImage} />
            ) : (
              <Text style={styles.headerAvatarText}>
                {(livePeerName || 'U').charAt(0).toUpperCase()}
              </Text>
            )}
          </View>
          <View style={styles.headerTextWrap}>
            <Text style={styles.roomTitle} numberOfLines={1}>
              {livePeerName || 'Chat Room'}
            </Text>
            <Text style={styles.headerSub}>Smart Telecom Chat</Text>
          </View>
        </View>

        <View style={styles.rightSpacer} />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              Koi message nahi hai abhi. Pehla message ya network log bhej kar baat shuru karo!
            </Text>
          }
          renderItem={({ item }) => {
            const activeUid = auth.currentUser?.uid || currentUser?.uid;
            const isMine = item.senderId === activeUid;
            const isSeen = isMine && isMessageSeenByPeer(item);
            const isLogCard = item.type === 'network_log' && item.logData;

            return (
              <View
                style={[
                  styles.bubble,
                  isMine ? styles.myBubble : styles.peerBubble
                ]}
              >
                {!isMine && (
                  <Text style={styles.senderLabel}>
                    {item.senderName || 'User'}
                  </Text>
                )}

                {isLogCard ? (
                  <View
                    style={[
                      styles.logCard,
                      isMine ? styles.myLogCard : styles.peerLogCard
                    ]}
                  >
                    <Text
                      style={[
                        styles.logTitle,
                        isMine ? styles.myMessageText : styles.peerMessageText
                      ]}
                    >
                      📊 {item.logData.networkType} • {item.logData.status}
                    </Text>
                    <Text
                      style={[
                        styles.logDetail,
                        isMine ? styles.mySubText : styles.peerSubText
                      ]}
                    >
                      Signal: {item.logData.signalDbm} dBm | Latency: {item.logData.latencyMs} ms
                    </Text>
                    {Boolean(item.logData.note) && (
                      <Text
                        style={[
                          styles.logDetail,
                          isMine ? styles.mySubText : styles.peerSubText
                        ]}
                      >
                        Note: {item.logData.note}
                      </Text>
                    )}
                  </View>
                ) : (
                  <Text
                    style={[
                      styles.messageText,
                      isMine ? styles.myMessageText : styles.peerMessageText
                    ]}
                  >
                    {item.text}
                  </Text>
                )}

                <View style={styles.metaRow}>
                  <Text
                    style={[
                      styles.timeText,
                      isMine ? styles.myTimeText : styles.peerTimeText
                    ]}
                  >
                    {formatMessageTime(item.createdAt)}
                  </Text>

                  {isMine && (
                    <Text
                      style={[
                        styles.tickText,
                        isSeen ? styles.tickSeen : styles.tickSent
                      ]}
                    >
                      {isSeen ? '✓✓' : '✓'}
                    </Text>
                  )}
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Input Bar + Share Log Button */}
      <View style={styles.inputBar}>
        <Pressable
          style={styles.logBtn}
          onPress={handleOpenLogModal}
          disabled={sending}
        >
          <Text style={styles.logBtnText}>Log</Text>
        </Pressable>

        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor={COLORS.muted}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={1000}
        />

        <Pressable
          style={[
            styles.sendBtn,
            (!text.trim() || sending) && styles.sendBtnDisabled
          ]}
          onPress={handleSend}
          disabled={!text.trim() || sending}
        >
          <Text style={styles.sendText}>{sending ? '...' : 'Send'}</Text>
        </Pressable>
      </View>

      {/* Firestore Saved Network Logs Picker Modal */}
      <Modal
        visible={logModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setLogModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Share Saved Network Log</Text>
              <Pressable onPress={() => setLogModalVisible(false)}>
                <Text style={styles.closeText}>Close</Text>
              </Pressable>
            </View>

            {logsLoading ? (
              <View style={styles.modalCenter}>
                <ActivityIndicator size="large" color={COLORS.primary} />
              </View>
            ) : (
              <FlatList
                data={userLogs}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.modalList}
                ListEmptyComponent={
                  <Text style={styles.emptyText}>
                    Koi saved network log nahi mila. Pehle Network tab mein log save karo.
                  </Text>
                }
                renderItem={({ item }) => {
                  const netType = item.networkType || '4G LTE';
                  const status = item.status || 'Log';
                  const signal = item.signalDbm ?? 'N/A';
                  const latency = item.latencyMs ?? 'N/A';
                  const isBusy = sendingLogId === item.id;

                  return (
                    <Pressable
                      style={styles.logPickerItem}
                      onPress={() => handleSelectLog(item)}
                      disabled={Boolean(sendingLogId)}
                    >
                      <View style={styles.logPickerInfo}>
                        <Text style={styles.logPickerTitle}>
                          {netType} • {status}
                        </Text>
                        <Text style={styles.logPickerSub}>
                          Signal: {signal} dBm | Latency: {latency} ms
                        </Text>
                        {Boolean(item.note) && (
                          <Text style={styles.logPickerNote} numberOfLines={1}>
                            Note: {item.note}
                          </Text>
                        )}
                        <Text style={styles.logPickerDate}>
                          {formatLogDate(item.createdAt)}
                        </Text>
                      </View>
                      <Text style={styles.shareBadge}>
                        {isBusy ? '...' : 'Share'}
                      </Text>
                    </Pressable>
                  );
                }}
              />
            )}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingTop: 48,
    paddingBottom: 12,
    paddingHorizontal: 14
  },
  backBtn: {
    paddingVertical: 4,
    paddingRight: 6
  },
  backText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600'
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    gap: 8
  },
  headerAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden'
  },
  headerAvatarImage: {
    width: '100%',
    height: '100%'
  },
  headerAvatarText: {
    color: COLORS.background,
    fontWeight: 'bold',
    fontSize: 15
  },
  headerTextWrap: {
    maxWidth: '75%'
  },
  roomTitle: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold'
  },
  headerSub: {
    color: COLORS.muted,
    fontSize: 11
  },
  rightSpacer: {
    width: 44
  },
  messagesList: {
    padding: 14,
    paddingBottom: 20,
    gap: 10
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 9
  },
  myBubble: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4
  },
  peerBubble: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderBottomLeftRadius: 4
  },
  senderLabel: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 3
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20
  },
  myMessageText: {
    color: COLORS.background,
    fontWeight: '500'
  },
  peerMessageText: {
    color: COLORS.white
  },
  logCard: {
    borderRadius: 10,
    padding: 10,
    marginBottom: 2
  },
  myLogCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.14)'
  },
  peerLogCard: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  logTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4
  },
  logDetail: {
    fontSize: 12,
    lineHeight: 18
  },
  mySubText: {
    color: COLORS.background
  },
  peerSubText: {
    color: COLORS.muted
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4
  },
  timeText: {
    fontSize: 10
  },
  myTimeText: {
    color: 'rgba(0, 0, 0, 0.65)'
  },
  peerTimeText: {
    color: COLORS.muted
  },
  tickText: {
    fontSize: 12,
    fontWeight: 'bold'
  },
  tickSent: {
    color: 'rgba(0, 0, 0, 0.55)'
  },
  tickSeen: {
    color: '#0F172A'
  },
  emptyText: {
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 32,
    fontSize: 13,
    paddingHorizontal: 16
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 8
  },
  logBtn: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 11,
    justifyContent: 'center',
    alignItems: 'center'
  },
  logBtnText: {
    color: COLORS.primary,
    fontWeight: 'bold',
    fontSize: 12
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.background,
    color: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    maxHeight: 110,
    fontSize: 14
  },
  sendBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center'
  },
  sendBtnDisabled: {
    opacity: 0.5
  },
  sendText: {
    color: COLORS.background,
    fontWeight: 'bold',
    fontSize: 14
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end'
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    maxHeight: '72%',
    paddingBottom: 20
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border
  },
  modalTitle: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold'
  },
  closeText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600'
  },
  modalCenter: {
    padding: 36,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalList: {
    padding: 14,
    gap: 10
  },
  logPickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    gap: 10
  },
  logPickerInfo: {
    flex: 1
  },
  logPickerTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 2
  },
  logPickerSub: {
    color: COLORS.muted,
    fontSize: 12
  },
  logPickerNote: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 2
  },
  logPickerDate: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4
  },
  shareBadge: {
    color: COLORS.primary,
    fontWeight: 'bold',
    fontSize: 13
  }
});