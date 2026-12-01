import API from "./api";

export const loginUser = async (email, password) => {  
  try {
    const response = await API.post("/accounts/login/", {
      email: email,
      password: password,
    });

    return response.data;
  } catch (error) {
    throw error.response?.data || "Login failed";
  }
};

export const getPatientQuestions = async (patientId) => {
  console.log(patientId);
  try {
    const response = await API.get(
      `/questionnaires/assignments/patient/${patientId}/`,
    );

    console.log("questions", response.data);
    return response.data;
  } catch (error) {
    throw error.response?.data || "Failed to fetch questions";
  }
};

export const textToVoice = async (text) => {
  try {
    const response = await API.post("/monitoring/text/to-voice/", {
      text: text,
    });

    return response.data;
  } catch (error) {
    console.log("TextToVoice API error:", error.response?.data);
    console.log("Status:", error.response?.status);
    console.log("Full error:", error);

    throw error.response?.data || "Text to voice failed";
  }
};

import { Platform } from "react-native";

export const voiceToText = async (uri) => {
  try {
    const formData = new FormData();

    if (Platform.OS === "web") {
      // For web, we need to convert WebM to WAV
      console.log("Converting WebM to WAV...");

      // Fetch the blob
      const response = await fetch(uri);
      const webmBlob = await response.blob();

      // Convert WebM to WAV using Web Audio API
      const wavBlob = await convertWebMToWAV(webmBlob);

      console.log("Converted WAV blob:", {
        size: wavBlob.size,
        type: wavBlob.type,
      });

      // Create file with WAV format
      formData.append("file", wavBlob, "voice.wav");
      console.log("Web audio file: voice.wav", "size:", wavBlob.size);
    } else {
      // For mobile, we need to ensure WAV format
      // If recording in M4A, we need to convert (this would require a native module)
      const fileInfo = await FileSystem.getInfoAsync(uri);
      console.log("Mobile file info:", fileInfo);

      if (!fileInfo.exists) {
        throw new Error("File does not exist");
      }

      // For now, send as is - you might need to implement conversion for mobile too
      formData.append("file", {
        uri: uri,
        name: "voice.m4a",
        type: "audio/m4a",
      });
    }

    console.log("Sending voice to text...");

    const response = await API.post("/monitoring/voice/to-text/", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      timeout: 30000,
    });

    return response.data;
  } catch (error) {
    console.log(
      "VoiceToText API error:",
      error.response?.data || error.message,
    );
    throw error.response?.data || { error: "Voice processing failed" };
  }
};

// WebM to WAV conversion function for web
const convertWebMToWAV = (webmBlob) => {
  return new Promise((resolve, reject) => {
    // Create audio context
    const audioContext = new (
      window.AudioContext || window.webkitAudioContext
    )();

    // Create file reader
    const fileReader = new FileReader();

    fileReader.onload = async () => {
      try {
        // Decode audio data
        const audioBuffer = await audioContext.decodeAudioData(
          fileReader.result,
        );

        // Convert to WAV
        const wavBuffer = audioBufferToWav(audioBuffer);

        // Create WAV blob
        const wavBlob = new Blob([wavBuffer], { type: "audio/wav" });

        resolve(wavBlob);
      } catch (error) {
        reject(error);
      } finally {
        audioContext.close();
      }
    };

    fileReader.onerror = () => {
      reject(new Error("Failed to read blob"));
    };

    fileReader.readAsArrayBuffer(webmBlob);
  });
};

// Convert AudioBuffer to WAV format
const audioBufferToWav = (buffer) => {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;

  // Interleave audio data
  const interleaved = interleaveAudio(buffer);

  // Calculate sizes
  const bytesPerSample = bitDepth / 8;
  const dataSize = interleaved.length * bytesPerSample;
  const headerSize = 44; // WAV header size
  const totalSize = headerSize + dataSize;

  // Create buffer
  const wavBuffer = new ArrayBuffer(totalSize);
  const view = new DataView(wavBuffer);

  // Write WAV header
  writeString(view, 0, "RIFF");
  view.setUint32(4, totalSize - 8, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true); // fmt chunk size
  view.setUint16(20, format, true); // audio format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true); // byte rate
  view.setUint16(32, numChannels * bytesPerSample, true); // block align
  view.setUint16(34, bitDepth, true);
  writeString(view, 36, "data");
  view.setUint32(40, dataSize, true);

  // Write audio data
  const offset = 44;
  const bytes = new Int16Array(wavBuffer, offset, dataSize / 2);

  // Convert float32 to int16
  for (let i = 0; i < interleaved.length; i++) {
    const s = Math.max(-1, Math.min(1, interleaved[i]));
    bytes[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }

  return wavBuffer;
};

// Interleave audio channels
const interleaveAudio = (buffer) => {
  const numChannels = buffer.numberOfChannels;
  const length = buffer.length;
  const result = new Float32Array(length * numChannels);

  for (let i = 0; i < length; i++) {
    for (let channel = 0; channel < numChannels; channel++) {
      result[i * numChannels + channel] = buffer.getChannelData(channel)[i];
    }
  }

  return result;
};

// Helper to write string to DataView
const writeString = (view, offset, string) => {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
};
export const translateToTamil = async (text) => {
  try {
    const response = await API.post("/monitoring/translate/to-tamil/", {
      text: text,
    });

    // console.log("Translation API response:", response.data);

    return response.data.translated; // ✅ correct field
  } catch (error) {
    console.log("Translation error:", error);
    return text;
  }
};

export const submitAnswers = async (payload) => {
  try {
    const res = await API.post(
      "/questionnaires/patient/questionnaire/submit/",
      payload,
    );

    return res.data;
  } catch (error) {
    console.log("Submit Error:", error.response?.data);
    throw error;
  }
};

// services/AuthServices.js (or api.js)


export const getPatientFood = async (patientId) => {
  try {
    const response = await API.get(
      `/patients/patient-food/${patientId}/`
    );

    return response.data;
  } catch (error) {
    console.log("Food API Error:", error.response?.data);
    throw error.response?.data || "Failed to fetch food data";
  }
};

export const getMedicalRecords = async (patientId) => {
  try {
    const response = await API.get(
      `/patients/medical-records/${patientId}/`
    );

    return response.data;
  } catch (error) {
    console.log("Medical Records API Error:", error.response?.data);
    throw error.response?.data || "Failed to fetch medical records";
  }
};

export const getMedicationsByPatientId = async (patientId) => {
  try {
    console.log("Fetching medical records for patient ID:", patientId);
    
    const response = await API.get(
      `/patients/medical-records/${patientId}/`
    );

    console.log("Medications API Response:", response.data);
    
    // Check if response has success flag
    if (response.data && response.data.success === true) {
      return response.data.data; // Return the data object
    }
    
    return response.data;
  } catch (error) {
    console.log("Medications API Error:", error.response?.data);
    console.log("Status Code:", error.response?.status);
    throw error.response?.data || "Failed to fetch medications";
  }
};

export const getPatientAlerts = async (patientId) => {
  try {
    const response = await API.get(
      `/monitoring/alerts/patient/${patientId}/`
    );

    return response.data;
  } catch (error) {
    console.log("Alerts API Error:", error.response?.data);
    throw error.response?.data || "Failed to fetch alerts";
  }
};