import AntDesign from '@expo/vector-icons/AntDesign'; // For the close icon
import Ionicons from '@expo/vector-icons/FontAwesome6'; // For the bell icon
import Fontisto from '@expo/vector-icons/Fontisto'; // For the language icon

import { Audio } from 'expo-av';
import { Accelerometer } from 'expo-sensors';
import { useEffect, useRef, useState } from 'react';
import { ImageBackground, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// Define the threshold for movement (you can adjust this)
// This is the minimum acceleration magnitude needed to trigger the sound.
const MOVEMENT_THRESHOLD = 1.2; 

// The local path to your bear bell sound file
const BELL_SOUND_FILE = require('../assets/bear-bell.mp3');
const WALLPAPER = require('../assets/images/bearbell.jpg');


export default function App() {
  // State to track if the bell sound functionality is ON or OFF
  const [isBellActive, setIsBellActive] = useState(false);
  
  // Language selection state
  const [language, setLanguage] = useState('en');
  const [langModalVisible, setLangModalVisible] = useState(false);

  // Ref to hold the sound object, which persists across renders
  const soundRef = useRef(null); 
  
  // Ref to hold the Accelerometer subscription object
  const subscriptionRef = useRef(null); 

  // Supported languages and simple translations
  const LANGUAGES = [
    { code: 'en', label: 'English' },
    { code: 'ja', label: '日本語' },
    { code: 'zh', label: '中文' },
  ];

  const TEXTS = {
    en: { tap: 'Tap to activate', move: 'Move phone to ring', select: '語言' },
    ja: { tap: 'タップで起動', move: 'スマホを動かして鳴らす', select: 'Language' },
    zh: { tap: '點擊啟動', move: '移動手機響鈴', select: 'Language' },
  };

  // --- Audio Logic ---
  
  // 1. Load and Unload the sound object
  useEffect(() => {
    const loadSound = async () => {
      try {
        await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true, // Ensures playback in silent mode
      });

        const { sound } = await Audio.Sound.createAsync(BELL_SOUND_FILE);
        soundRef.current = sound;
        // This is important: Set the sound to not loop initially
        await sound.setIsLoopingAsync(false); 
        await sound.setVolumeAsync(1.0);
      } catch (error) {
        console.error('Error loading sound:', error);
      }
    };

    const unloadSound = async () => {
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }
    };

    loadSound(); // Load the sound when the component mounts

    // Clean-up function: Unload the sound when the component unmounts
    return () => unloadSound(); 
  }, []);

  // 2. Function to play the sound
  const playBellSound = async () => {
    if (soundRef.current) {
      try {
        await soundRef.current.setVolumeAsync(1.0);
        // Stop any currently playing instance and reset to the beginning
        await soundRef.current.stopAsync();
        await soundRef.current.setPositionAsync(0); 
        await soundRef.current.playAsync(); // Play the sound
      } catch (error) {
        console.error('Error playing sound:', error);
      }
    }
  };

  // --- Sensor Logic ---
  
  // 3. Start/Stop the Accelerometer listener based on isBellActive state
  useEffect(() => {
    if (isBellActive) {
      // Start listening to accelerometer data updates
      subscriptionRef.current = Accelerometer.addListener(accelerometerData => {
        const { x, y, z } = accelerometerData;
        
        // Calculate the magnitude of the total acceleration vector
        // This gives a measure of movement regardless of direction
        const magnitude = Math.sqrt(x * x + y * y + z * z);

        // Check if movement exceeds the defined threshold
        if (magnitude > MOVEMENT_THRESHOLD) {
          playBellSound();
        }
      });
      // Set the update interval (e.g., 200ms)
      Accelerometer.setUpdateInterval(110); 
    } else {
      // Stop listening when the bell is inactive
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
        subscriptionRef.current = null;
      }
    }

    // Clean-up function: Ensure the listener is removed when the state changes or component unmounts
    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
        subscriptionRef.current = null;
      }
    };
  }, [isBellActive]); // Re-run this effect when isBellActive changes

  // 4. Toggle the bell state on button press
  const toggleBell = () => {
    setIsBellActive(prev => {
      const newState = !prev;
      // Play sound immediately when activating
      if (newState) {
        playBellSound();
      }
      return newState;
    });
  };

  // --- UI Rendering ---

  return (
    <ImageBackground 
      source={WALLPAPER}
      style={styles.container}
      resizeMode="cover"
    > 
    {/* Language selector button (top-right) */}
    <TouchableOpacity style={styles.langButton} onPress={() => setLangModalVisible(true)}>
      <Fontisto name="world-o" size={24} color="yellow" />
      <Text style={styles.langButtonText}>{TEXTS[language].select}</Text>
    </TouchableOpacity>

    {/* Language selection modal */}
    <Modal
      visible={langModalVisible}
      transparent
      animationType="fade"
      onRequestClose={() => setLangModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {LANGUAGES.map(({ code, label }) => (
            <TouchableOpacity
              key={code}
              style={styles.modalItem}
              onPress={() => {
                setLanguage(code);
                setLangModalVisible(false);
              }}
            >
              <Text style={[styles.modalItemText, language === code && styles.modalItemTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.modalClose} onPress={() => setLangModalVisible(false)}>
            <AntDesign name="close-circle" size={24} color="white" />
          </TouchableOpacity>
       </View>
      </View>
    </Modal>
    

    <View style={styles.overlay}>

      <TouchableOpacity 
        style={[styles.bellButton, isBellActive && styles.bellButtonActive]} 
        onPress={toggleBell}
      >
        <Ionicons 
          name={isBellActive ? "bell" : "bell-slash"} 
          size={250} 
          color={isBellActive ? "#FFD700" : "#A9A9A9"} 
        />
         <Text style={styles.statusText}>
          {isBellActive ? TEXTS[language].move : TEXTS[language].tap}
        </Text>
      </TouchableOpacity>
      
    </View>
  </ImageBackground>
);
}

// --- Styles ---

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)', // Semi-transparent dark overlay
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 180,
  },
    langButton: {
    position: 'absolute',
    top: 48,
    right: 18,
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langButtonText: {
    marginTop: 8,
    color: '#fff',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: 260,
    backgroundColor: '#222',
    borderRadius: 10,
    padding: 12,
    alignItems: 'stretch',
  },
  modalItem: {
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  modalItemText: {
    color: '#fff',
    fontSize: 16,
  },
  modalItemTextActive: {
    color: '#FFD700',
    fontWeight: '600',
  },
  modalClose: {
    marginTop: 8,
    alignSelf: 'center',
    padding: 8,
  },
  modalCloseText: { color: '#aaa' },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 50,
  },
  bellButton: {
    padding: 30,
    borderRadius: 150,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  bellButtonActive: {
    backgroundColor: 'transparent', // Darker red when active
  },
  statusText: {
    marginTop: 20,
    fontSize: 18,
    color: '#FFF',
    textAlign: 'center',
  },
});