import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useState, useEffect } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { loginUser } from "../Services/authService";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [secureText, setSecureText] = useState(true);
  const [currentDate, setCurrentDate] = useState("");
  const [currentTime, setCurrentTime] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Update date and time
    const updateDateTime = () => {
      const now = new Date();
      const date = now.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
      const time = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
      setCurrentDate(date);
      setCurrentTime(time);
    };

    updateDateTime();
    const interval = setInterval(updateDateTime, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  // Debug: Check what's in storage when component mounts
  useEffect(() => {
    const checkStorage = async () => {
      const existingPatientId = await AsyncStorage.getItem("patientId");
      console.log("🔍 Existing patientId in storage on Login screen:", existingPatientId);
    };
    checkStorage();
  }, []);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Error", "Please enter both email and password");
      return;
    }

    setIsLoading(true);

    try {
      const response = await loginUser(email, password);

      console.log("Login Success - Full Response:", JSON.stringify(response.data, null, 2));

      const accessToken = response.data.tokens?.access;
      const refreshToken = response.data.tokens?.refresh;
      const user = response.data.user;

      // Validate tokens
      if (!accessToken || !refreshToken) {
        console.error("Missing tokens in response");
        Alert.alert("Login Failed", "Invalid response from server");
        setIsLoading(false);
        return;
      }

      // Save tokens
      await AsyncStorage.setItem("accessToken", String(accessToken));
      await AsyncStorage.setItem("refreshToken", String(refreshToken));

      // Save user info
      if (user.username) {
        await AsyncStorage.setItem("username", String(user.username));
      }
      
      if (user.user_id) {
        await AsyncStorage.setItem("userId", String(user.user_id));
      }
      
      // ✅ CRITICAL FIX: Save patientId with proper validation
      // Try multiple possible field names
      const patientIdValue = user.patient_id || user.id || user.patientId || user.user_id;
      
      console.log("🔍 Extracted patientId value:", patientIdValue);
      console.log("🔍 Full user object:", user);
      
      if (patientIdValue && patientIdValue !== 'undefined' && patientIdValue !== 'null' && patientIdValue !== '') {
        await AsyncStorage.setItem("patientId", String(patientIdValue));
        console.log("✅ Patient ID saved successfully:", patientIdValue);
      } else {
        console.error("❌ No valid patient_id found in response");
        console.log("Available user fields:", Object.keys(user));
        // Don't save invalid patientId - set empty string
        await AsyncStorage.setItem("patientId", "");
      }
      
      if (user.user_type) {
        await AsyncStorage.setItem("userType", String(user.user_type));
      }

      // ✅ Verify all data was saved correctly
      const savedPatientId = await AsyncStorage.getItem("patientId");
      const savedAccessToken = await AsyncStorage.getItem("accessToken");
      const savedUserId = await AsyncStorage.getItem("userId");
      
      console.log("🔍 Verification after save:");
      console.log("  - Patient ID:", savedPatientId);
      console.log("  - Access Token:", savedAccessToken ? "Saved ✅" : "Missing ❌");
      console.log("  - User ID:", savedUserId);
      console.log("  - Username:", await AsyncStorage.getItem("username"));
      
      setIsLoading(false);
      
      // Check if patientId is valid before navigating
      if (!savedPatientId || savedPatientId === '' || savedPatientId === 'undefined' || savedPatientId === 'null') {
        console.warn("⚠️ Warning: No valid patientId saved. Some features may not work.");
        Alert.alert(
          "Warning",
          "Patient ID not found. Some features may be limited. Contact support.",
          [{ text: "Continue", onPress: () => router.replace("/(tabs)") }]
        );
      } else {
        router.replace("/(tabs)");
      }
      
    } catch (error) {
      console.log("Login Error:", error);
      console.log("Error details:", error?.response?.data);
      setIsLoading(false);
      Alert.alert(
        "Login Failed",
        error?.response?.data?.detail || error?.detail || "Invalid email or password. Please try again."
      );
    }
  };

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      <KeyboardAvoidingView 
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            {/* Logo / Title Section */}
            <View style={styles.headerSection}>
              <View style={styles.iconContainer}>
                <Ionicons name="medical" size={48} color="#2563eb" />
              </View>
              <Text style={styles.title}>HealthCare</Text>
              <Text style={styles.welcomeText}>Welcome back</Text>
              <Text style={styles.subtitle}>Sign in to your account to continue</Text>
            </View>

            {/* Form Section */}
            <View style={styles.formSection}>
              {/* Email Field */}
              <Text style={styles.label}>EMAIL ADDRESS</Text>
              <TextInput
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholderTextColor="#9ca3af"
              />

              {/* Password Field */}
              <Text style={styles.label}>PASSWORD</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  placeholder="Password"
                  secureTextEntry={secureText}
                  style={styles.passwordInput}
                  value={password}
                  onChangeText={setPassword}
                  placeholderTextColor="#9ca3af"
                />
                <TouchableOpacity
                  onPress={() => setSecureText(!secureText)}
                  style={styles.eyeButton}
                >
                  <Ionicons
                    name={secureText ? "eye-off-outline" : "eye-outline"}
                    size={22}
                    color="#6b7280"
                  />
                </TouchableOpacity>
              </View>

              {/* Forgot Password */}
              <TouchableOpacity style={styles.forgotPasswordContainer}>
                <Text style={styles.forgotPasswordText}>Forgot password?</Text>
              </TouchableOpacity>

              {/* Login Button */}
              <TouchableOpacity 
                style={[styles.loginButton, isLoading && styles.loginButtonDisabled]} 
                onPress={handleLogin}
                disabled={isLoading}
              >
                <Text style={styles.loginText}>
                  {isLoading ? "Logging in..." : "Login"}
                </Text>
              </TouchableOpacity>

              {/* Date/Time Footer */}
              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  {currentDate} • {currentTime}
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  content: {
    width: "100%",
    maxWidth: 400,
    paddingHorizontal: 24,
    justifyContent: "center",
  },
  // Header Section
  headerSection: {
    alignItems: "center",
    marginBottom: 40,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#2563eb",
    marginBottom: 8,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: "600",
    color: "#1f2937",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: "#6b7280",
    textAlign: "center",
  },
  // Form Section
  formSection: {
    width: "100%",
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6b7280",
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  input: {
    width: "100%",
    padding: 14,
    borderWidth: 1.5,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    marginBottom: 20,
    backgroundColor: "#f9fafb",
    fontSize: 16,
    color: "#111827",
  },
  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    backgroundColor: "#f9fafb",
    marginBottom: 12,
  },
  passwordInput: {
    flex: 1,
    padding: 14,
    fontSize: 16,
    color: "#111827",
  },
  eyeButton: {
    paddingHorizontal: 12,
  },
  forgotPasswordContainer: {
    alignSelf: "flex-end",
    marginBottom: 32,
  },
  forgotPasswordText: {
    color: "#2563eb",
    fontSize: 14,
    fontWeight: "500",
  },
  loginButton: {
    backgroundColor: "#2563eb",
    padding: 16,
    borderRadius: 12,
    shadowColor: "#2563eb",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginText: {
    color: "#ffffff",
    textAlign: "center",
    fontSize: 18,
    fontWeight: "700",
  },
  footer: {
    marginTop: 32,
    alignItems: "center",
  },
  footerText: {
    fontSize: 12,
    color: "#9ca3af",
  },
});