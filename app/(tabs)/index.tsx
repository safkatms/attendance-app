import AsyncStorage from "@react-native-async-storage/async-storage";
import axios, { isAxiosError } from "axios";
import * as Location from "expo-location";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { ENDPOINTS } from "@/constants/api";
import { LinearGradient } from "expo-linear-gradient";

type AttendanceStatus = "checked_in" | "not_checked_in";

export default function HomeScreen() {
  const router = useRouter();

  const [status, setStatus] = useState<AttendanceStatus>("not_checked_in");
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [isInsideOffice, setIsInsideOffice] = useState<boolean | null>(null);

  const OFFICE_LAT = 23.879519563992734;
  const OFFICE_LNG = 90.38392643291218;
  const MAX_DISTANCE = 100;

  const getDistance = (
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ) => {
    const R = 6371e3;

    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;

    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  };

  const checkLocation = async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        setIsInsideOffice(null);
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});

      const distance = getDistance(
        loc.coords.latitude,
        loc.coords.longitude,
        OFFICE_LAT,
        OFFICE_LNG,
      );

      setIsInsideOffice(distance <= MAX_DISTANCE);
    } catch {
      setIsInsideOffice(null);
    }
  };

  const getHeaders = async () => {
    const token = await AsyncStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      return null;
    }

    return {
      Authorization: `Bearer ${token}`,
    };
  };

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);

    const token = await AsyncStorage.getItem("token");

    if (!token) {
      router.replace("/login");
      return;
    }

    const stored = await AsyncStorage.getItem("attendanceStatus");

    setStatus(stored === "checked_in" ? "checked_in" : "not_checked_in");

    setLoadingStatus(false);
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      loadStatus();
      checkLocation();
    }, [loadStatus]),
  );

  const checkIn = async () => {
    try {
      setIsCheckingIn(true);

      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        Alert.alert("Location needed");
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});

      const headers = await getHeaders();

      if (!headers) return;

      await axios.post(
        ENDPOINTS.checkIn,
        {
          lat: loc.coords.latitude,
          lng: loc.coords.longitude,
        },
        { headers },
      );

      await AsyncStorage.setItem("attendanceStatus", "checked_in");

      setStatus("checked_in");

      Alert.alert("Success", "Checked In");
    } catch (err) {
      if (isAxiosError(err)) {
        Alert.alert(
          "Error",
          String(err.response?.data?.message ?? "Check-in failed"),
        );
      } else {
        Alert.alert("Error", "Check-in failed");
      }
    } finally {
      setIsCheckingIn(false);
    }
  };

  const checkOut = async () => {
    try {
      setIsCheckingOut(true);

      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        Alert.alert("Location needed");
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});

      const headers = await getHeaders();

      if (!headers) return;

      await axios.post(
        ENDPOINTS.checkOut,
        {
          lat: loc.coords.latitude,
          lng: loc.coords.longitude,
        },
        { headers },
      );

      await AsyncStorage.setItem("attendanceStatus", "not_checked_in");

      setStatus("not_checked_in");

      Alert.alert("Success", "Checked Out");
    } catch (err) {
      if (isAxiosError(err)) {
        Alert.alert(
          "Error",
          String(err.response?.data?.message ?? "Check-out failed"),
        );
      } else {
        Alert.alert("Error", "Check-out failed");
      }
    } finally {
      setIsCheckingOut(false);
    }
  };

  const logout = () => {
    Alert.alert("Logout", "Are you sure?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.clear();
          router.replace("/login");
        },
      },
    ]);
  };

  const isCheckedIn = useMemo(() => status === "checked_in", [status]);

  if (loadingStatus) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <Text>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.hello}>Hello 👋</Text>
          <Text style={styles.welcome}>Welcome back</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.statusLine}>
            Status:{" "}
            <Text style={styles.bold}>
              {isCheckedIn ? "Checked In" : "Not Checked In"}
            </Text>
          </Text>

          {!isCheckedIn && (
            <Pressable
              onPress={checkIn}
              disabled={isCheckingIn || isInsideOffice === false}
            >
              <LinearGradient
                colors={
                  isInsideOffice === false
                    ? ["#9CA3AF", "#9CA3AF"]
                    : ["#3B82F6", "#2563EB"]
                }
                style={styles.mainButton}
              >
                <Text style={styles.mainButtonText}>
                  {isCheckingIn ? "Checking In..." : "Check In"}
                </Text>
              </LinearGradient>
            </Pressable>
          )}

          <View style={styles.infoWrap}>
            <View style={styles.infoRow}>
              <Text>Date:</Text>
              <Text style={styles.bold}>{new Date().toDateString()}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text>Location:</Text>

              {isInsideOffice === null ? (
                <Text>Checking...</Text>
              ) : (
                <Text style={isInsideOffice ? styles.green : styles.red}>
                  {isInsideOffice ? "Inside Office" : "Outside Office"}
                </Text>
              )}
            </View>
          </View>
        </View>

        {isCheckedIn && (
          <Pressable
            onPress={checkOut}
            disabled={isCheckingOut}
            style={styles.checkoutCard}
          >
            <Text>{isCheckingOut ? "Checking Out..." : "Check Out"}</Text>
          </Pressable>
        )}

        <Pressable onPress={logout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F3F4F6",
  },

  container: {
    flex: 1,
    padding: 16,
    gap: 16,
    marginTop: 20,
  },

  header: {
    marginBottom: 10,
  },

  hello: {
    fontSize: 22,
    fontWeight: "700",
  },

  welcome: {
    color: "#6B7280",
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
  },

  statusLine: {
    marginBottom: 10,
  },

  mainButton: {
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: "center",
    marginBottom: 12,
  },

  mainButtonText: {
    color: "#fff",
    fontWeight: "700",
  },

  infoWrap: {
    gap: 6,
  },

  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  bold: {
    fontWeight: "700",
  },

  green: {
    color: "#16A34A",
    fontWeight: "600",
  },

  red: {
    color: "#DC2626",
    fontWeight: "600",
  },

  checkoutCard: {
    backgroundColor: "#DCFCE7",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },

  logoutButton: {
    marginTop: "auto",
    padding: 14,
    backgroundColor: "#FEE2E2",
    borderRadius: 12,
    alignItems: "center",
  },

  logoutText: {
    color: "#DC2626",
    fontWeight: "700",
  },
});
