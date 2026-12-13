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
  ActivityIndicator,
  Image
} from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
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
  const [photoUrl, setPhotoUrl] = useState('');
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingPhoto, setUpdatingPhoto] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [draftName, setDraftName] = useState(name);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (!firebaseUser) {
        setPhotoUrl('');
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
          setPhotoUrl(data.photoURL || '');
        } else {
          setName(firebaseUser.displayName || 'User');
          setPhotoUrl('');
        }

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

  async function handlePickAndSavePhoto() {
    const activeUser = auth.currentUser || user;
    if (!activeUser) {
      Alert.alert('Not Logged In', 'Please login again to change your photo.');
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permission Required',
        'Profile picture select karne ke liye gallery/photos permission allow karein.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.35,
      base64: true
    });

    if (result.canceled || !result.assets?.[0]) {
      return;
    }

    const asset = result.assets[0];
    if (!asset.base64) {
      Alert.alert('Image Error', 'Selected image read nahi ho saki.');
      return;
    }

    const mimeType = asset.mimeType || 'image/jpeg';
    const dataUri = `data:${mimeType};base64,${asset.base64}`;

    // Firestore document size safe rakhne ke liye ~700 KB limit check
    if (dataUri.length > 700000) {
      Alert.alert(
        'Image Too Large',
        'Thori chhoti image select karein ya crop zoom kam rakhein.'
      );
      return;
    }

    setUpdatingPhoto(true);
    try {
      await setDoc(
        doc(db, 'users', activeUser.uid),
        {
          uid: activeUser.uid,
          name,
          email: activeUser.email || email,
          photoURL: dataUri,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );

      setPhotoUrl(dataUri);
      Alert.alert('Updated', 'Profile picture successfully update ho gayi.');
    } catch (error) {
      console.log('Update photo error:', error.code, error.message);
      Alert.alert(
        'Photo Update Failed',
        `${error.code || 'error'}: ${error.message}`
      );
    } finally {
      setUpdatingPhoto(false);
    }
  }

  async function handleRemovePhoto() {
    const activeUser = auth.currentUser || user;
    if (!activeUser || !photoUrl) return;

    setUpdatingPhoto(true);
    try {
      await setDoc(
        doc(db, 'users', activeUser.uid),
        {
          photoURL: '',
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
      setPhotoUrl('');
      Alert.alert('Removed', 'Profile picture remove kar di gayi.');
    } catch (error) {
      console.log('Remove photo error:', error.code, error.message);
      Alert.alert('Error', 'Profile picture remove nahi ho saki.');
    } finally {
      setUpdatingPhoto(false);
    }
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
          photoURL: photoUrl || '',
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
    <ScrollView
      contentContainerStyle={styles.scrollContainer}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>My Profile</Text>

      <Pressable
        style={styles.avatarCircle}
        onPress={handlePickAndSavePhoto}
        disabled={updatingPhoto}
      >
        {updatingPhoto ? (
          <ActivityIndicator size="small" color={COLORS.primary} />
        ) : photoUrl ? (
          <Image source={{ uri: photoUrl }} style={styles.avatarImage} />
        ) : (
          <Text style={styles.avatarText}>
            {(name || 'U').charAt(0).toUpperCase()}
          </Text>
        )}
      </Pressable>

      <View style={styles.photoActionsRow}>
        <Pressable
          style={styles.photoActionBtn}
          onPress={handlePickAndSavePhoto}
          disabled={updatingPhoto}
        >
          <Text style={styles.photoActionText}>
            {photoUrl ? 'Change Photo' : 'Add Photo'}
          </Text>
        </Pressable>

        {Boolean(photoUrl) && (
          <Pressable
            style={[styles.photoActionBtn, styles.removePhotoBtn]}
            onPress={handleRemovePhoto}
            disabled={updatingPhoto}
          >
            <Text style={styles.removePhotoText}>Remove</Text>
          </Pressable>
        )}
      </View>

      <Text style={styles.name}>{name}</Text>
      <Text style={styles.email}>{email || 'No email available'}</Text>

      <Pressable style={styles.button} onPress={openEditModal}>
        <Text style={styles.buttonText}>Edit Name</Text>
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
    </ScrollView>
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
  scrollContainer: {
    flexGrow: 1,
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
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: COLORS.card,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 26,
    overflow: 'hidden'
  },
  avatarImage: {
    width: '100%',
    height: '100%'
  },
  avatarText: {
    color: COLORS.primary,
    fontSize: 38,
    fontWeight: 'bold'
  },
  photoActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14
  },
  photoActionBtn: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10
  },
  photoActionText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '600'
  },
  removePhotoBtn: {
    borderColor: COLORS.danger
  },
  removePhotoText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '600'
  },
  name: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 16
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
    marginTop: 28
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