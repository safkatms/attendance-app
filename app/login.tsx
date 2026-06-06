import AsyncStorage from "@react-native-async-storage/async-storage";
import axios, { isAxiosError } from "axios";
import { useRouter } from "expo-router";
import { jwtDecode } from "jwt-decode";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { ENDPOINTS } from "@/constants/api";
import { LinearGradient } from "expo-linear-gradient";

export default function Login() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const disableLogin = useMemo(() => {
    return (
      isLoading || email.trim().length === 0 || password.trim().length === 0
    );
  }, [email, isLoading, password]);

  const login = async () => {
    if (disableLogin) {
      return;
    }

    try {
      setIsLoading(true);
      setError("");

      const res = await axios.post(ENDPOINTS.login, {
        email: email.trim(),
        password,
      });

      const token = res.data?.data?.accessToken;
      if (!token) {
        setError("Unable to log in right now. Please try again.");
        return;
      }

      await AsyncStorage.setItem("token", token);
      await AsyncStorage.setItem("attendanceStatus", "not_checked_in");

      try {
        const decoded = jwtDecode<{ role?: string }>(token);
        const role = decoded.role || "USER";
        await AsyncStorage.setItem("userRole", role);
      } catch {
        // If decode fails, store default role
        await AsyncStorage.setItem("userRole", "USER");
      }

      router.replace("/(tabs)");
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 401) {
        setError("Invalid email or password.");
      } else {
        setError("Check your internet connection");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.container}
      >
        {/* Logo */}
        <View style={styles.logoWrap}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoMark}>A</Text>
          </View>
          <Text style={styles.appName}>Attendance App</Text>
          <Text style={styles.subtitle}>Employee Check-In System</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Text style={styles.label}>Email or Employee ID</Text>
          <TextInput
            style={styles.input}
            placeholder="your.email@company.com"
            placeholderTextColor="#9CA3AF"
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your password"
            placeholderTextColor="#9CA3AF"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          {/* Login Button */}
          <Pressable
            disabled={disableLogin}
            onPress={login}
            style={{ marginTop: 10 }}
          >
            <LinearGradient
              colors={["#3B82F6", "#2563EB"]}
              style={[styles.button, disableLogin && { opacity: 0.6 }]}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Log In</Text>
              )}
            </LinearGradient>
          </Pressable>

          <Text style={styles.footerText}>
            Contact admin for account access
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },

  logoWrap: {
    alignItems: "center",
    marginBottom: 30,
  },
  logoCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#E0F2FE",
    alignItems: "center",
    justifyContent: "center",
  },
  logoMark: {
    fontSize: 32,
    fontWeight: "700",
    color: "#2563EB",
  },
  appName: {
    fontSize: 22,
    fontWeight: "700",
    marginTop: 10,
    color: "#111827",
  },
  subtitle: {
    fontSize: 14,
    color: "#6B7280",
  },

  form: {
    gap: 10,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
  },
  input: {
    backgroundColor: "#F3F4F6",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: "#111827",
  },

  error: {
    color: "#DC2626",
    fontSize: 14,
  },

  button: {
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    height: 50,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  footerText: {
    textAlign: "center",
    marginTop: 16,
    color: "#6B7280",
    fontSize: 13,
  },
});
