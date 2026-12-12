import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  Alert,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  ActivityIndicator
} from 'react-native';
import { router } from 'expo-router';
import { onAuthStateChanged, signOut, updateProfile } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import FormInput from '../../components/FormInput';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../constants/theme';
import { auth, db } from '../../config/firebase';

export default function Profile() {
  const [user, setUser] = useState(auth.currentUser);
  const [name, setName] = useState(auth.currentUser?.displayName || 'User');
  const [email, setEmail] = useState(auth.currentUser?.email || '');
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [draftName, setDraftName] = useState(name);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (!firebaseUser) {
        setLoadingProfile(false);
        return;
      }

      const authEmail = firebaseUser.email || '';
      setEmail(authEmail);

      if (firebaseUser.displayName) {
        setName(firebaseUser.displayName);
      }

      try {
        const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (snap.exists()) {
          const data = snap.data();
          setName(data.name || firebaseUser.displayName || 'User');
        } else {
          setName(firebaseUser.displayName || 'User');
        }

        // Firestore mein hamesha login (Auth) email sync rakho
        await setDoc(
          doc(db, 'users', firebaseUser.uid),
          {
            uid: firebaseUser.uid,
            email: authEmail,
            updatedAt: serverTimestamp()
          },
          { merge: true }
        );
      } catch (error) {
        console.log('Load profile error:', error.code, error.message);
      } finally {
        setLoadingProfile(false);
      }
    });

    return unsubscribe;
  }, []);

  function openEditModal() {
    setDraftName(name);
    setModalVisible(true);
  }

  async function handleSaveProfile() {
    const trimmedName = draftName.trim();

    if (!trimmedName) {
      Alert.alert('Error', 'Please enter your name.');
      return;
    }

    if (trimmedName.length < 2) {
      Alert.alert('Invalid Name', 'Name must be at least 2 characters.');
      return;
    }

    const activeUser = auth.currentUser || user;
    if (!activeUser) {
      Alert.alert('Not Logged In', 'Please login again to update your profile.');
      return;
    }

    const authEmail = activeUser.email || email;
    setSaving(true);

    try {
      await updateProfile(activeUser, { displayName: trimmedName });

      await setDoc(
        doc(db, 'users', activeUser.uid),
        {
          uid: activeUser.uid,
          name: trimmedName,
          email: authEmail,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );

      setName(trimmedName);
      setEmail(authEmail);
      setModalVisible(false);
      Alert.alert('Updated', 'Name successfully update ho gaya.');
    } catch (error) {
      console.log('Save profile error:', error.code, error.message);
      Alert.alert(
        'Update Failed',
        `${error.code || 'error'}: ${error.message}`
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await signOut(auth);
      router.replace('/(auth)/login');
    } catch (error) {
      Alert.alert('Logout Failed', 'Could not sign out. Please try again.');
    } finally {
      setLoggingOut(false);
    }
  }

  if (loadingProfile) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Profile</Text>

      <View style={styles.avatarCircle}>
        <Text style={styles.avatarText}>
          {(name || 'U').charAt(0).toUpperCase()}
        </Text>
      </View>

      <Text style={styles.name}>{name}</Text>
      <Text style={styles.email}>{email || 'No email available'}</Text>

      <Pressable style={styles.button} onPress={openEditModal}>
        <Text style={styles.buttonText}>Edit Profile</Text>
      </Pressable>

      <Pressable
        style={styles.logout}
        onPress={handleLogout}
        disabled={loggingOut}
      >
        <Text style={styles.buttonText}>
          {loggingOut ? 'Logging out...' : 'Logout'}
        </Text>
      </Pressable>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={styles.modalScroll}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Edit Name</Text>
              <Text style={styles.modalSubtitle}>
                Email address locked hai, sirf name update hoga
              </Text>

              <FormInput
                label="Full Name"
                placeholder="Enter your name"
                value={draftName}
                onChangeText={setDraftName}
              />

              <View style={styles.lockedEmailBox}>
                <Text style={styles.lockedLabel}>Email Address (Locked)</Text>
                <Text style={styles.lockedValue}>
                  {email || 'No email available'}
                </Text>
              </View>

              <PrimaryButton
                title="Save Changes"
                onPress={handleSaveProfile}
                loading={saving}
              />

              <Pressable
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20
  },
  title: {
    color: COLORS.white,
    fontSize: 25,
    fontWeight: 'bold'
  },
  avatarCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: COLORS.card,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 30
  },
  avatarText: {
    color: COLORS.primary,
    fontSize: 36,
    fontWeight: 'bold'
  },
  name: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 15
  },
  email: {
    color: COLORS.muted,
    marginTop: 8
  },
  button: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    marginTop: 30
  },
  logout: {
    backgroundColor: COLORS.danger,
    padding: 15,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    marginTop: 14
  },
  buttonText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: 15
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(7, 22, 41, 0.85)'
  },
  modalScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    padding: 20
  },
  modalTitle: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: 'bold'
  },
  modalSubtitle: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 6,
    marginBottom: 20
  },
  lockedEmailBox: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16
  },
  lockedLabel: {
    color: COLORS.muted,
    fontSize: 12,
    marginBottom: 4
  },
  lockedValue: {
    color: COLORS.muted,
    fontSize: 14
  },
  cancelButton: {
    padding: 12,
    alignItems: 'center',
    marginTop: 6
  },
  cancelText: {
    color: COLORS.muted,
    fontSize: 14,
    fontWeight: '600'
  }
});