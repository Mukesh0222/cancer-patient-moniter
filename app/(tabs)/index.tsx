import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useTranslation } from "react-i18next";
import { Ionicons } from "@expo/vector-icons";
import { 
  getPatientQuestions, 
  translateToTamil, 
  textToVoice, 
  submitAnswers, 
  voiceToText 
} from "../Services/authService";
import { useEffect, useState, useRef } from "react";
import { Audio } from "expo-av";
import { Platform } from "react-native";
import * as FileSystem from "expo-file-system";
import i18n from "i18next";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function Home() {
  const { t } = useTranslation();

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [answers, setAnswers] = useState({});
  const [answerTypes, setAnswerTypes] = useState({}); // Track input method: 'voice' or 'button'
  const [recording, setRecording] = useState();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userId, setUserId] = useState(null);
  const [username, setUsername] = useState("");
  const [userType, setUserType] = useState("");
  const [usernameTa, setUsernameTa] = useState("");
  const [userTypeTa, setUserTypeTa] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isConvertingVoice, setIsConvertingVoice] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const recordingTimer = useRef(null);

  // force rerender when language changes
  const [, forceUpdate] = useState(0);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (recordingTimer.current) {
        clearInterval(recordingTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    const translateUserDetails = async () => {
      try {
        if (i18n.language === "ta") {
          const nameTa = await translateToTamil(username);
          const typeTa = await translateToTamil(userType);

          setUsernameTa(nameTa);
          setUserTypeTa(typeTa);
        }
      } catch (err) {
        console.log("Translation error:", err);
      }
    };

    if (username && userType) {
      translateUserDetails();
    }
  }, [i18n.language, username, userType]);

  const loadUserData = async () => {
    try {
      const storedUserId = await AsyncStorage.getItem("userId");
      const storedUsername = await AsyncStorage.getItem("username");
      const storedUserType = await AsyncStorage.getItem("userType");

      // CHECK IF ALREADY SUBMITTED
      const submittedDate = await AsyncStorage.getItem("questionnaireSubmittedDate");
      const today = new Date().toISOString().split("T")[0];

      if (submittedDate === today) {
        setIsSubmitted(true);
        return;
      }

      if (storedUserId && submittedDate !== today) {
        setUserId(storedUserId);
        fetchQuestions(storedUserId);
      }

      if (storedUsername) setUsername(storedUsername);
      if (storedUserType) setUserType(storedUserType);

    } catch (error) {
      console.log("AsyncStorage error:", error);
    }
  };

  useEffect(() => {
    loadUserData();
  }, []);

  useEffect(() => {
    const handleLanguageChange = () => {
      forceUpdate((n) => n + 1);
    };

    i18n.on("languageChanged", handleLanguageChange);

    return () => {
      i18n.off("languageChanged", handleLanguageChange);
    };
  }, []);

  const handleSubmitAnswers = async () => {
  try {
    setIsSubmitting(true);

    const patientId = await AsyncStorage.getItem("patientId");

    const validationErrors = [];
    const validAnswers = [];

    for (const [assignedId, ans] of Object.entries(answers)) {

      const question = questions.find(q => String(q.id) === String(assignedId));

      if (!question) {
        validationErrors.push(`Question not found for ID: ${assignedId}`);
        continue;
      }

      let formattedAnswer = String(ans).trim();

      // remove punctuation from voice recognition
      formattedAnswer = formattedAnswer.replace(/[^\w\s]/gi, "");

      /* -------------------- YES / NO -------------------- */

      if (question.question_type === "YES_NO") {

        const normalized = formattedAnswer.toLowerCase();

        if (!["yes", "no"].includes(normalized)) {
          validationErrors.push(
            `Question "${question.text_en}" has invalid YES/NO answer: ${formattedAnswer}`
          );
          continue;
        }

        formattedAnswer = normalized === "yes" ? "YES" : "NO";
      }

      /* -------------------- SCALE -------------------- */

      else if (question.question_type === "SCALE") {

        const num = parseInt(formattedAnswer);

        if (
          isNaN(num) ||
          num < question.scale_min ||
          num > question.scale_max
        ) {
          validationErrors.push(
            `Question "${question.text_en}" has invalid scale answer: ${formattedAnswer} (should be ${question.scale_min}-${question.scale_max})`
          );
          continue;
        }

        formattedAnswer = num.toString();
      }

      /* -------------------- MULTIPLE CHOICE -------------------- */

      else {

        const options = Array.isArray(question.options_en)
          ? question.options_en
          : [];

        const normalizedAnswer = formattedAnswer.toLowerCase();

        const exactMatch = options.find(
          opt => opt.toLowerCase() === normalizedAnswer
        );

        const partialMatch = options.find(
          opt =>
            opt.toLowerCase().includes(normalizedAnswer) ||
            normalizedAnswer.includes(opt.toLowerCase())
        );

        if (!exactMatch && !partialMatch && options.length > 0) {
          validationErrors.push(
            `Question "${question.text_en}" has invalid answer: ${formattedAnswer}. Expected one of: ${options.join(", ")}`
          );
          continue;
        }

        formattedAnswer = exactMatch || partialMatch;
      }

      validAnswers.push({
        question_id: question.question_id,
        answer: formattedAnswer,
        input_method: answerTypes[assignedId] || "button",
        timestamp: new Date().toISOString(),
      });
    }

    /* -------------------- VALIDATION ERROR -------------------- */

    if (validationErrors.length > 0) {

      console.log("Validation errors:", validationErrors);

      Alert.alert(
        i18n.language === "ta" ? "சரிபார்ப்பு பிழை" : "Validation Error",
        i18n.language === "ta"
          ? `${validationErrors.length} பதில்களில் சிக்கல் உள்ளது.`
          : `${validationErrors.length} answers have issues.`
      );

      setIsSubmitting(false);
      return;
    }

    /* -------------------- CREATE PAYLOAD -------------------- */

    const payload = {
      patient_id: Number(patientId),
      answers: validAnswers,
      submitted_at: new Date().toISOString(),
      total_questions: questions.length,
      answered_count: validAnswers.length,
    };

    console.log("Submitting payload:", JSON.stringify(payload, null, 2));

    const res = await submitAnswers(payload);

    console.log("API Response:", res);

    /* -------------------- SUCCESS -------------------- */

    if (res?.success) {

      const today = new Date().toISOString().split("T")[0];

      await AsyncStorage.setItem("questionnaireSubmittedDate", today);

      setIsSubmitted(true);

      const voiceAnswers = Object.values(answerTypes).filter(
        type => type === "voice"
      ).length;

      const message =
        i18n.language === "ta"
          ? `உங்கள் பதில்கள் வெற்றிகரமாக சமர்ப்பிக்கப்பட்டன`
          : `Your answers have been submitted successfully`;

      Alert.alert(
        i18n.language === "ta" ? "வெற்றி" : "Success",
        message
      );

    }

    /* -------------------- PARTIAL SAVE -------------------- */

    else {

      const savedCount = res?.data?.saved_count || 0;
      const errors = res?.errors || [];

      console.log("Submission errors:", errors);

      let errorMessage = res?.message || "Submission failed";

      if (savedCount > 0 && savedCount < questions.length) {
        errorMessage =
          i18n.language === "ta"
            ? `${savedCount} பதில்கள் மட்டுமே சேமிக்கப்பட்டன`
            : `Only ${savedCount} answers were saved`;
      }

      Alert.alert(
        i18n.language === "ta" ? "பிழை" : "Error",
        errorMessage
      );
    }

  } catch (error) {

    console.log("Submit error:", error?.response?.data || error);

    const errorDetail =
      error?.response?.data?.errors ||
      error?.response?.data?.message;

    Alert.alert(
      i18n.language === "ta" ? "பிழை" : "Error",
      errorDetail || "Submission failed"
    );

  } finally {
    setIsSubmitting(false);
  }
};

  const playQuestionVoice = async () => {
    try {
      if (!currentQuestion || isPlaying) return;

      setIsPlaying(true);

      let questionText =
        i18n.language === "ta"
          ? currentQuestion.text_ta
          : currentQuestion.text_en;

      let options =
        i18n.language === "ta"
          ? currentQuestion.options_ta
          : currentQuestion.options_en;

      if (typeof options === "string") {
        options = options.split(",");
      }

      const fullText = `${questionText}. ${options?.join(", ")}`;

      const res = await textToVoice(fullText);

      if (!res?.audio) return;

      const audioUri = `data:audio/${res.format};base64,${res.audio}`;

      const { sound } = await Audio.Sound.createAsync({
        uri: audioUri
      });

      await sound.playAsync();

      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.didJustFinish) {
          setIsPlaying(false);
        }
      });
    } catch (error) {
      console.log("Voice error:", error);
      setIsPlaying(false);
    }
  };

  const startRecording = async () => {
  try {
    await Audio.requestPermissionsAsync();

    // Clear any existing timer
    if (recordingTimer.current) {
      clearInterval(recordingTimer.current);
    }

    setRecordingDuration(0);
    
    // Base options that work for all platforms
    const baseOptions = {
      android: {
        extension: ".m4a",
        outputFormat: Audio.RECORDING_OPTION_ANDROID_OUTPUT_FORMAT_MPEG_4,
        audioEncoder: Audio.RECORDING_OPTION_ANDROID_AUDIO_ENCODER_AAC,
        sampleRate: 44100,
        numberOfChannels: 1,
        bitRate: 128000,
      },
      ios: {
        extension: ".m4a",
        audioQuality: Audio.RECORDING_OPTION_IOS_AUDIO_QUALITY_HIGH,
        sampleRate: 44100,
        numberOfChannels: 1,
        bitRate: 128000,
        linearPCMBitDepth: 16,
        linearPCMIsBigEndian: false,
        linearPCMIsFloat: false,
      },
    };

    // Add web-specific options based on platform
    if (Platform.OS === 'web') {
      baseOptions.web = {
        mimeType: "audio/webm",
        bitsPerSecond: 128000,
      };
    }

    console.log("Starting recording with options:", baseOptions);

    const { recording } = await Audio.Recording.createAsync(baseOptions);
    setRecording(recording);

    // Start timer
    recordingTimer.current = setInterval(() => {
      setRecordingDuration(prev => prev + 1);
    }, 1000);

  } catch (err) {
    console.log("Recording error:", err);
    
    // More descriptive error message
    let errorMessage = i18n.language === "ta" 
      ? "பதிவு செய்ய முடியவில்லை" 
      : "Could not start recording";
      
    if (err.message.includes("permission")) {
      errorMessage = i18n.language === "ta"
        ? "மைக்ரோஃபோன் அனுமதி தேவை"
        : "Microphone permission required";
    }
    
    Alert.alert(
      i18n.language === "ta" ? "பிழை" : "Error",
      errorMessage
    );
  }
};

 const stopRecording = async () => {
  try {
    if (!recording) return;

    // Stop timer
    if (recordingTimer.current) {
      clearInterval(recordingTimer.current);
    }

    console.log("Stopping recording...");
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();
    setRecording(null);
    setIsConvertingVoice(true);

    console.log("Audio URI:", uri);
    console.log("Platform:", Platform.OS);

    // Check file size
    let fileSize = 0;
    if (Platform.OS === 'web') {
      try {
        const response = await fetch(uri);
        const blob = await response.blob();
        fileSize = blob.size;
        console.log("Web blob size:", fileSize);
      } catch (blobError) {
        console.log("Blob check error:", blobError);
      }
    }

    if (fileSize > 0 && fileSize < 1000) {
      throw new Error("Recording too short");
    }

    Alert.alert(
      i18n.language === "ta" ? "செயலாக்கம்" : "Processing",
      i18n.language === "ta" ? "உங்கள் குரலை மாற்றுகிறது..." : "Converting your voice..."
    );

    console.log("Calling voiceToText API...");
    const result = await voiceToText(uri);

    console.log("Voice result:", result);

    if (result?.text) {
      let spokenAnswer = result.text.trim();
      console.log("Raw spoken answer:", spokenAnswer);

      // Get the original text if available (for Tamil responses)
      const originalText = result.original_text || "";
      console.log("Original text:", originalText);

      // Format answer based on question type
      if (currentQuestion.question_type === "YES_NO") {
        // Handle YES/NO questions
        const upperAnswer = spokenAnswer.toUpperCase();
        if (upperAnswer.includes("YES") || upperAnswer.includes("YEAH") || upperAnswer === "Y") {
          spokenAnswer = "YES";
        } else if (upperAnswer.includes("NO") || upperAnswer.includes("NOPE") || upperAnswer === "N") {
          spokenAnswer = "NO";
        } else {
          throw new Error("Could not understand YES/NO answer");
        }
      } 
      else if (currentQuestion.question_type === "SCALE") {
        // Handle scale questions
        const numbers = spokenAnswer.match(/\d+/g);
        if (numbers && numbers[0]) {
          const num = parseInt(numbers[0]);
          if (num >= currentQuestion.scale_min && num <= currentQuestion.scale_max) {
            spokenAnswer = num.toString();
          } else {
            throw new Error(`Number out of range (${currentQuestion.scale_min}-${currentQuestion.scale_max})`);
          }
        } else {
          throw new Error("Could not understand number");
        }
      }
      else {
        // MULTIPLE CHOICE - handle translated answers
        const options = Array.isArray(currentQuestion.options_en) 
          ? currentQuestion.options_en 
          : [];
        
        console.log("Available options:", options);
        
        // Try to match the spoken answer with options
        let matchedOption = null;
        
        // First try: exact match with original text (Tamil)
        if (originalText) {
          matchedOption = options.find(opt => 
            opt.toLowerCase() === originalText.toLowerCase().trim()
          );
        }
        
        // Second try: match with translated text
        if (!matchedOption) {
          matchedOption = options.find(opt => 
            opt.toLowerCase() === spokenAnswer.toLowerCase().trim()
          );
        }
        
        // Third try: partial match
        if (!matchedOption) {
          const normalizedSpoken = spokenAnswer.toLowerCase().trim();
          matchedOption = options.find(opt => 
            opt.toLowerCase().includes(normalizedSpoken) || 
            normalizedSpoken.includes(opt.toLowerCase())
          );
        }
        
        // Fourth try: match with first few letters
        if (!matchedOption && spokenAnswer.length >= 3) {
          const firstThree = spokenAnswer.substring(0, 3).toLowerCase();
          matchedOption = options.find(opt => 
            opt.toLowerCase().startsWith(firstThree)
          );
        }
        
        if (matchedOption) {
          spokenAnswer = matchedOption;
          console.log(`Matched to option: ${matchedOption}`);
        } else {
          // Show available options
          const optionsList = options.join('", "');
          throw new Error(`Please say one of: "${optionsList}"`);
        }
      }

      console.log("Formatted answer:", spokenAnswer);

      // Save answer
      setAnswers((prev) => ({
        ...prev,
        [String(currentQuestion.id)]: spokenAnswer,
      }));

      setAnswerTypes((prev) => ({
        ...prev,
        [String(currentQuestion.id)]: 'voice',
      }));

      setSelectedAnswer(spokenAnswer);

      Alert.alert(
        i18n.language === "ta" ? "வெற்றி" : "Success",
        i18n.language === "ta" 
          ? `உங்கள் பதில்: "${spokenAnswer}"` 
          : `Your answer: "${spokenAnswer}"`
      );

      if (currentIndex < questions.length - 1) {
        setTimeout(() => {
          setCurrentIndex(currentIndex + 1);
          setSelectedAnswer(null);
        }, 1500);
      }
    } else {
      throw new Error(result?.error || "No text received from voice");
    }
  } catch (error) {
    console.log("Recording error:", error);
    
    let errorMessage = i18n.language === "ta" 
      ? "குரலை புரிந்து கொள்ள முடியவில்லை. மீண்டும் முயற்சிக்கவும்." 
      : "Could not understand voice. Please try again.";
    
    if (error.message.includes("Please say one of:")) {
      errorMessage = error.message;
    }
    
    Alert.alert(
      i18n.language === "ta" ? "பிழை" : "Error",
      errorMessage
    );
  } finally {
    setIsConvertingVoice(false);
    setRecordingDuration(0);
  }
};
  const fetchQuestions = async () => {
    try {
      const storedUserId = await AsyncStorage.getItem("patientId");

      if (!storedUserId) {
        console.log("No patientId found in storage");
        return;
      }

      const res = await getPatientQuestions(storedUserId);

      if (!res?.data) return;

      const questionsData = res.data.flatMap((assignment) =>
        assignment.assigned_questions.map((q) => {
          let options = [];

          try {
            if (typeof q.question_details?.options === "string") {
              const cleaned = q.question_details.options.replace(/'/g, '"');
              options = JSON.parse(cleaned);
            } else if (Array.isArray(q.question_details?.options)) {
              options = q.question_details.options;
            }
          } catch {
            options = [];
          }

          return {
            id: q.assigned_question_id,
            question_id: q.question_details?.question_id,
            question_type: q.question_details?.question_type,
            scale_min: q.question_details?.scale_min,
            scale_max: q.question_details?.scale_max,
            text_en: q.question_details?.text || "",
            options_en: options,
          };
        })
      );

      const translated = await Promise.all(
        questionsData.map(async (q) => {
          let text_ta = q.text_en;
          let options_ta = q.options_en;

          if (i18n.language === "ta") {
            try {
              text_ta = await translateToTamil(q.text_en);

              options_ta = await Promise.all(
                q.options_en.map((o) => translateToTamil(o))
              );
            } catch (err) {
              console.log("Translation error:", err);
            }
          }

          return {
            ...q,
            text_ta,
            options_ta,
          };
        })
      );

      setQuestions(translated);
      
      // Initialize answer types for all questions
      const initialTypes = {};
      translated.forEach(q => {
        initialTypes[String(q.id)] = null;
      });
      setAnswerTypes(initialTypes);

    } catch (error) {
      console.log("Fetch questions error:", error);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, []);

  const currentQuestion = questions[currentIndex];

  const isOptionSelected = (questionId, optionValue) => {
    return String(answers[questionId]) === String(optionValue);
  };

  const areAllQuestionsAnswered = () => {
    if (!questions || questions.length === 0) return false;
    const answeredCount = Object.keys(answers).length;
    return answeredCount === questions.length;
  };

  const allAnswered = areAllQuestionsAnswered();

  const splitOptions = (text) => {
    if (!text) return [];
    const matches = text.match(/[A-D]\.\s[^A-D]+(?=(?:[A-D]\.|$))/g);
    return matches ? matches.map((o) => o.trim()) : [text];
  };

  const handleOptionSelect = (optionValue) => {
    setSelectedAnswer(optionValue);
    setAnswers((prev) => ({
      ...prev,
      [String(currentQuestion.id)]: optionValue,
    }));
    // Track that this answer came from button selection
    setAnswerTypes((prev) => ({
      ...prev,
      [String(currentQuestion.id)]: 'button',
    }));
  };

  const renderOptions = () => {
    if (!currentQuestion) return null;

    // Show current answer if exists (either from voice or button)
    const currentAnswer = answers[String(currentQuestion.id)];
    const currentAnswerType = answerTypes[String(currentQuestion.id)];

    // YES / NO
    if (currentQuestion.question_type === "YES_NO") {
      return (
        <View style={styles.optionsRow}>
          <TouchableOpacity
            style={[
              styles.optionCard,
              isOptionSelected(currentQuestion.id, "YES") && styles.selectedOption,
              currentAnswerType === 'voice' && currentAnswer === "YES" && styles.voiceSelectedOption,
            ]}
            onPress={() => handleOptionSelect("YES")}
          >
            <Ionicons 
              name={isOptionSelected(currentQuestion.id, "YES") ? "checkmark-circle" : "radio-button-off"} 
              size={20} 
              color={isOptionSelected(currentQuestion.id, "YES") ? "#2563eb" : "#64748b"} 
              style={{ marginRight: 8 }}
            />
            <Text style={[
              styles.optionText,
              isOptionSelected(currentQuestion.id, "YES") && styles.selectedOptionText
            ]}>{t("yes")}</Text>
            {currentAnswerType === 'voice' && currentAnswer === "YES" && (
              <Ionicons name="mic" size={16} color="#2563eb" style={{ marginLeft: 8 }} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.optionCard,
              isOptionSelected(currentQuestion.id, "NO") && styles.selectedOption,
              currentAnswerType === 'voice' && currentAnswer === "NO" && styles.voiceSelectedOption,
            ]}
            onPress={() => handleOptionSelect("NO")}
          >
            <Ionicons 
              name={isOptionSelected(currentQuestion.id, "NO") ? "checkmark-circle" : "radio-button-off"} 
              size={20} 
              color={isOptionSelected(currentQuestion.id, "NO") ? "#2563eb" : "#64748b"} 
              style={{ marginRight: 8 }}
            />
            <Text style={[
              styles.optionText,
              isOptionSelected(currentQuestion.id, "NO") && styles.selectedOptionText
            ]}>{t("no")}</Text>
            {currentAnswerType === 'voice' && currentAnswer === "NO" && (
              <Ionicons name="mic" size={16} color="#2563eb" style={{ marginLeft: 8 }} />
            )}
          </TouchableOpacity>
        </View>
      );
    }

    // SCALE
    if (currentQuestion.question_type === "SCALE") {
      const numbers = [];

      for (let i = currentQuestion.scale_min; i <= currentQuestion.scale_max; i++) {
        numbers.push(i);
      }

      return (
        <View style={styles.scaleContainer}>
          {numbers.map((num) => (
            <TouchableOpacity
              key={num}
              style={[
                styles.scaleBtn,
                isOptionSelected(currentQuestion.id, num) && styles.selectedScaleBtn,
                currentAnswerType === 'voice' && String(currentAnswer) === String(num) && styles.voiceSelectedScaleBtn,
              ]}
              onPress={() => handleOptionSelect(num)}
            >
              <Text style={[
                styles.scaleBtnText,
                isOptionSelected(currentQuestion.id, num) && styles.selectedScaleText
              ]}>{num}</Text>
              {currentAnswerType === 'voice' && String(currentAnswer) === String(num) && (
                <Ionicons name="mic" size={12} color="#fff" style={{ position: 'absolute', top: 2, right: 2 }} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      );
    }

    // MULTIPLE CHOICE
    const optionsEn = Array.isArray(currentQuestion.options_en)
      ? currentQuestion.options_en
      : typeof currentQuestion.options_en === "string"
      ? splitOptions(currentQuestion.options_en)
      : [];

    const optionsTa = Array.isArray(currentQuestion.options_ta)
      ? currentQuestion.options_ta
      : typeof currentQuestion.options_ta === "string"
      ? splitOptions(currentQuestion.options_ta)
      : [];

    return (
      <View style={styles.multipleChoiceContainer}>
        {optionsEn.map((optEn, index) => {
          const optTa = optionsTa[index] || optEn;
          const displayText = i18n.language === "ta" ? optTa : optEn;
          const isSelected = isOptionSelected(currentQuestion.id, optEn);

          return (
            <TouchableOpacity
              key={index}
              style={[
                styles.multipleChoiceCard,
                isSelected && styles.selectedOption,
                currentAnswerType === 'voice' && currentAnswer === optEn && styles.voiceSelectedOption,
              ]}
              onPress={() => handleOptionSelect(optEn.trim())}
            >
              <Ionicons 
                name={isSelected ? "checkmark-circle" : "radio-button-off"} 
                size={20} 
                color={isSelected ? "#2563eb" : "#64748b"} 
                style={{ marginRight: 12 }}
              />
              <Text
                style={[
                  styles.multipleChoiceText,
                  isSelected && styles.selectedOptionText
                ]}
              >
                {displayText}
              </Text>
              {currentAnswerType === 'voice' && currentAnswer === optEn && (
                <Ionicons name="mic" size={16} color="#2563eb" style={{ marginLeft: 8 }} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const progressPercentage =
    questions.length > 0
      ? (Object.keys(answers).length / questions.length) * 100
      : 0;

  if (isSubmitted) {
    return (
      <View style={styles.submittedContainer}>
        
        <View style={styles.successCard}>
          <View style={styles.successIconContainer}>
            <Ionicons name="checkmark-circle" size={80} color="#16a34a" />
          </View>

          <Text style={styles.successTitle}>
            {i18n.language === "ta"
              ? "நீங்கள் அனைத்து கேள்விகளுக்கும் பதில் அளித்துவிட்டீர்கள்"
              : "You have answered all the questions"}
          </Text>

          <Text style={styles.successSubtitle}>
            {i18n.language === "ta"
              ? "நாளை மீண்டும் வரவும்"
              : "Please come back tomorrow"}
          </Text>

          <View style={styles.divider} />

          <View style={styles.helpCard}>
            <Text style={styles.helpTitle}>{t("help")}</Text>
            <TouchableOpacity style={styles.callBtn}>
              <Ionicons name="call" size={20} color="#fff" />
              <Text style={styles.callBtnText}>{t("call")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container} 
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.contentContainer}
    >
      {/* HEADER */}
      <View style={styles.topCard}>
        <Text style={styles.title}>{t("title")}</Text>

        <View style={styles.userInfoContainer}>
          <View style={styles.userInfoRow}>
            <Ionicons name="person-outline" size={16} color="#fff" />
            <Text style={styles.userText}>
              {i18n.language === "ta" ? "பயனர்" : "User"}: {i18n.language === "ta" ? usernameTa || username : username}
            </Text>
          </View>

          <View style={styles.userInfoRow}>
            <Ionicons name="people-outline" size={16} color="#fff" />
            <Text style={styles.userText}>
              {i18n.language === "ta" ? "வகை" : "Type"}: {i18n.language === "ta" ? userTypeTa || userType : userType}
            </Text>
          </View>
        </View>

        {questions.length > 0 && (
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${progressPercentage}%` },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {Object.keys(answers).length}/{questions.length}
            </Text>
          </View>
        )}
      </View>

      {/* QUESTION CARD - Only show if not all answered */}
      {!allAnswered && (
        <View style={styles.questionCard}>
          <View style={styles.questionHeader}>
            <Text style={styles.question}>
              {currentQuestion
                ? i18n.language === "ta"
                  ? currentQuestion.text_ta
                  : currentQuestion.text_en
                : t("loading")}
            </Text>

            <TouchableOpacity 
              onPress={playQuestionVoice}
              disabled={isPlaying}
              style={[
                styles.voiceButton,
                isPlaying && styles.voiceButtonActive
              ]}
            >
              <Ionicons
                name={isPlaying ? "volume-high" : "volume-medium"}
                size={24}
                color={isPlaying ? "#fff" : "#2563eb"}
              />
            </TouchableOpacity>
          </View>

          {/* Show answer type indicator if answered */}
          {answers[String(currentQuestion?.id)] && (
            <View style={styles.answerTypeIndicator}>
              <Ionicons 
                name={answerTypes[String(currentQuestion.id)] === 'voice' ? "mic" : "hand-right"} 
                size={14} 
                color="#64748b" 
              />
              <Text style={styles.answerTypeText}>
                {answerTypes[String(currentQuestion.id)] === 'voice' 
                  ? (i18n.language === "ta" ? "குரல் பதில்" : "Voice answer")
                  : (i18n.language === "ta" ? "பொத்தான் தேர்வு" : "Button selection")
                }
              </Text>
            </View>
          )}

          <View style={styles.questionFooter}>
            <View style={styles.questionCounterBadge}>
              <Text style={styles.questionCounterText}>
                {i18n.language === "ta" 
                  ? `கேள்வி ${currentIndex + 1} / ${questions.length}`
                  : `Q${currentIndex + 1}/${questions.length}`
                }
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* OPTIONS - Only show if not all answered */}
      {!allAnswered && (
        <View style={styles.optionsContainer}>
          <Text style={styles.optionsTitle}>
            {i18n.language === "ta" ? "உங்கள் பதிலைத் தேர்ந்தெடுக்கவும்" : "Select your answer"}
          </Text>
          {renderOptions()}
        </View>
      )}

      {/* VOICE INPUT - Only show if not all answered */}
      {!allAnswered && (
        <TouchableOpacity
          style={[
            styles.voiceBox, 
            recording && styles.recordingActive,
            isConvertingVoice && styles.convertingVoice
          ]}
          onPress={recording ? stopRecording : startRecording}
          disabled={isConvertingVoice}
        >
          {isConvertingVoice ? (
            <>
              <ActivityIndicator size="small" color="#2563eb" />
              <View style={styles.voiceTextContainer}>
                <Text style={styles.voiceText}>
                  {i18n.language === "ta" ? "மாற்றுகிறது..." : "Converting..."}
                </Text>
              </View>
            </>
          ) : (
            <>
              <Ionicons 
                name={recording ? "stop-circle" : "mic"} 
                size={28} 
                color={recording ? "#ef4444" : "#2563eb"} 
              />
              <View style={styles.voiceTextContainer}>
                <Text style={[styles.voiceText, recording && styles.recordingText]}>
                  {recording 
                    ? (i18n.language === "ta" ? "பதிவு நிறுத்து..." : "Stop Recording...")
                    : t("speak")
                  }
                </Text>
                {recording && (
                  <Text style={styles.recordingDuration}>
                    {formatTime(recordingDuration)}
                  </Text>
                )}
                {!recording && (
                  <Text style={styles.voiceSubtext}>
                    {i18n.language === "ta" ? "உங்கள் பதிலை குரலில் கூறவும்" : "Tap to speak your answer"}
                  </Text>
                )}
              </View>
            </>
          )}
        </TouchableOpacity>
      )}

      {/* NAVIGATION BUTTONS - Only show if not all answered */}
      {!allAnswered && (
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.prevBtn, currentIndex === 0 && styles.disabledBtn]}
            onPress={() => {
              if (currentIndex > 0) {
                setCurrentIndex(currentIndex - 1);
                setSelectedAnswer(answers[questions[currentIndex - 1]?.id] || null);
              }
            }}
            disabled={currentIndex === 0}
          >
            <Ionicons name="arrow-back" size={20} color={currentIndex === 0 ? "#9ca3af" : "#2563eb"} />
            <Text style={[styles.navText, currentIndex === 0 && styles.disabledText]}>
              {t("previous")}
            </Text>
          </TouchableOpacity>

          {currentIndex < questions.length - 1 && (
            <TouchableOpacity
              style={styles.nextBtn}
              onPress={() => {
                setCurrentIndex(currentIndex + 1);
                setSelectedAnswer(answers[questions[currentIndex + 1]?.id] || null);
              }}
            >
              <Text style={styles.nextText}>{t("next")}</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* ALL ANSWERED CARD */}
      {allAnswered && !isSubmitted && (
        <View style={styles.allAnsweredCard}>
          <Ionicons name="checkmark-circle" size={70} color="#16a34a" />
          <Text style={styles.allAnsweredText}>
            {i18n.language === "ta"
              ? "அனைத்து கேள்விகளுக்கும் பதில் அளிக்கப்பட்டுள்ளது"
              : "All questions answered"}
          </Text>
          
          {/* Show summary of input methods used */}
          <View style={styles.inputMethodSummary}>
            <View style={styles.summaryItem}>
              <Ionicons name="hand-right" size={16} color="#64748b" />
              <Text style={styles.summaryText}>
                {Object.values(answerTypes).filter(t => t === 'button').length} {i18n.language === "ta" ? "பொத்தான்" : "Button"}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Ionicons name="mic" size={16} color="#64748b" />
              <Text style={styles.summaryText}>
                {Object.values(answerTypes).filter(t => t === 'voice').length} {i18n.language === "ta" ? "குரல்" : "Voice"}
              </Text>
            </View>
          </View>

          <Text style={styles.allAnsweredSubtext}>
            {i18n.language === "ta"
              ? "உங்கள் பதில்களை சமர்ப்பிக்க கீழே உள்ள பொத்தானை அழுத்தவும்"
              : "Click the submit button below to send your answers"}
          </Text>
        </View>
      )}

      {/* SUBMIT BUTTON - Shows when all questions are answered */}
      {allAnswered && !isSubmitted && (
        <TouchableOpacity
          style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
          onPress={handleSubmitAnswers}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <ActivityIndicator size="small" color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.submitText}>
                {i18n.language === "ta" ? "சமர்ப்பிக்கப்படுகிறது..." : "Submitting..."}
              </Text>
            </>
          ) : (
            <>
              <Ionicons name="send" size={24} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.submitText}>
                {i18n.language === "ta" ? "பதில்களை சமர்ப்பிக்க" : "Submit Answers"}
              </Text>
            </>
          )}
        </TouchableOpacity>
      )}

      {/* HELP CARD */}
      <View style={styles.helpCard}>
        <Text style={styles.helpTitle}>{t("help")}</Text>
        <TouchableOpacity style={styles.callBtn}>
          <Ionicons name="call" size={20} color="#fff" />
          <Text style={styles.callBtnText}>{t("call")}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f0f9ff",
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 32,
  },

  // Header Styles
  topCard: {
    backgroundColor: "#2563eb",
    padding: 20,
    borderRadius: 24,
    marginBottom: 16,
    shadowColor: "#2563eb",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  title: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  userInfoContainer: {
    marginBottom: 12,
  },
  userInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  userText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 8,
    opacity: 0.9,
  },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 4,
    marginRight: 12,
    overflow: "hidden",
  },
  progressFill: {
    height: 8,
    backgroundColor: "#fff",
    borderRadius: 4,
  },
  progressText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },

  // Question Card Styles
  questionCard: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  questionHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  question: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1e293b",
    flex: 1,
    lineHeight: 26,
    marginRight: 12,
  },
  voiceButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#bfdbfe",
  },
  voiceButtonActive: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
  },
  answerTypeIndicator: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  answerTypeText: {
    fontSize: 12,
    color: "#64748b",
    marginLeft: 4,
  },
  questionFooter: {
    marginTop: 12,
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  questionCounterBadge: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  questionCounterText: {
    fontSize: 14,
    color: "#64748b",
    fontWeight: "600",
  },

  // Options Container Styles
  optionsContainer: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  optionsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#64748b",
    marginBottom: 16,
  },

  // YES/NO Options
  optionsRow: {
    flexDirection: "row",
    gap: 12,
  },
  optionCard: {
    flex: 1,
    flexDirection: "row",
    padding: 16,
    borderRadius: 16,
    backgroundColor: "#f8fafc",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#e2e8f0",
  },
  optionText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#334155",
  },
  selectedOption: {
    backgroundColor: "#dbeafe",
    borderColor: "#2563eb",
  },
  voiceSelectedOption: {
    backgroundColor: "#fef3c7",
    borderColor: "#f59e0b",
  },
  selectedOptionText: {
    color: "#2563eb",
    fontWeight: "700",
  },

  // Scale Options
  scaleContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
  scaleBtn: {
    width: 52,
    height: 52,
    backgroundColor: "#f8fafc",
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#e2e8f0",
    position: "relative",
  },
  scaleBtnText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#334155",
  },
  selectedScaleBtn: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
  },
  voiceSelectedScaleBtn: {
    backgroundColor: "#f59e0b",
    borderColor: "#f59e0b",
  },
  selectedScaleText: {
    color: "#fff",
    fontWeight: "700",
  },

  // Multiple Choice
  multipleChoiceContainer: {
    width: "100%",
    gap: 12,
  },
  multipleChoiceCard: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    padding: 16,
    borderRadius: 16,
    backgroundColor: "#f8fafc",
    borderWidth: 2,
    borderColor: "#e2e8f0",
  },
  multipleChoiceText: {
    fontSize: 16,
    color: "#334155",
    fontWeight: "500",
    flex: 1,
  },

  // Voice Input Styles
  voiceBox: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 20,
    marginBottom: 16,
    alignItems: "center",
    flexDirection: "row",
    borderWidth: 2,
    borderColor: "#bfdbfe",
    borderStyle: "dashed",
  },
  convertingVoice: {
    backgroundColor: "#f1f5f9",
    borderColor: "#94a3b8",
  },
  voiceTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  voiceText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#2563eb",
  },
  voiceSubtext: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 2,
  },
  recordingDuration: {
    fontSize: 14,
    color: "#ef4444",
    fontWeight: "600",
    marginTop: 2,
  },
  recordingActive: {
    backgroundColor: "#fee2e2",
    borderColor: "#ef4444",
  },
  recordingText: {
    color: "#ef4444",
  },

  // Navigation Buttons
  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
    gap: 12,
  },
  prevBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#bfdbfe",
    padding: 14,
    borderRadius: 16,
    flex: 1,
    backgroundColor: "#fff",
  },
  nextBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2563eb",
    padding: 14,
    borderRadius: 16,
    flex: 1,
    shadowColor: "#2563eb",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  nextText: {
    color: "#fff",
    marginRight: 8,
    fontWeight: "600",
    fontSize: 16,
  },
  navText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: "600",
    color: "#2563eb",
  },
  disabledBtn: {
    opacity: 0.5,
  },
  disabledText: {
    color: "#9ca3af",
  },

  // All Answered Card
  allAnsweredCard: {
    backgroundColor: "#dcfce7",
    padding: 30,
    borderRadius: 24,
    marginBottom: 20,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#86efac",
  },
  allAnsweredText: {
    fontSize: 22,
    fontWeight: "700",
    marginTop: 16,
    textAlign: "center",
    color: "#166534",
  },
  allAnsweredSubtext: {
    fontSize: 16,
    marginTop: 8,
    textAlign: "center",
    color: "#166534",
    opacity: 0.8,
  },
  inputMethodSummary: {
    flexDirection: "row",
    marginTop: 16,
    marginBottom: 8,
    gap: 16,
  },
  summaryItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  summaryText: {
    fontSize: 14,
    color: "#64748b",
    marginLeft: 4,
    fontWeight: "500",
  },

  // Submit Button
  submitBtn: {
    backgroundColor: "#16a34a",
    padding: 20,
    borderRadius: 24,
    alignItems: "center",
    marginBottom: 20,
    flexDirection: "row",
    justifyContent: "center",
    shadowColor: "#16a34a",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 20,
  },

  // Help Card
  helpCard: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  helpTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 12,
  },
  callBtn: {
    backgroundColor: "#ef4444",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    shadowColor: "#ef4444",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  callBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
    marginLeft: 8,
  },

  // Submitted Screen
  submittedContainer: {
    flex: 1,
    backgroundColor: "#f0f9ff",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  successCard: {
    backgroundColor: "#fff",
    borderRadius: 32,
    padding: 32,
    alignItems: "center",
    width: "100%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  successIconContainer: {
    backgroundColor: "#f0fdf4",
    padding: 20,
    borderRadius: 60,
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
    color: "#166534",
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 16,
    textAlign: "center",
    color: "#64748b",
    marginBottom: 24,
  },
  divider: {
    height: 1,
    backgroundColor: "#e2e8f0",
    width: "100%",
    marginBottom: 24,
  },
});