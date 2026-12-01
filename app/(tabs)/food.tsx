// import { View, Text, FlatList, StyleSheet, ScrollView, SafeAreaView, RefreshControl, ActivityIndicator } from "react-native";
// import { useEffect, useState } from "react";
// import { getPatientFood } from "../Services/authService";
// import AsyncStorage from "@react-native-async-storage/async-storage";
// import { useTranslation } from "react-i18next";

// export default function Food() {
//   const [data, setData] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);
//   const [error, setError] = useState(null);
//   const { t, i18n } = useTranslation();

//   useEffect(() => {
//     fetchFood();
//   }, [i18n.language]);

//   const fetchFood = async () => {
//     try {
//       setLoading(true);
//       setError(null);
//       const patientId = await AsyncStorage.getItem("patientId");
      
//       console.log("Fetching food data for patient:", patientId);
      
//       const response = await getPatientFood(patientId);
      
//       console.log("Food API Response:", response);
      
//       // Handle response structure
//       let foodData = response;
//       if (response && response.data) {
//         foodData = response.data;
//       }
      
//       setData(foodData);
//     } catch (err) {
//       console.log("Error fetching food data:", err);
//       setError(err.message || "Failed to load food data");
//     } finally {
//       setLoading(false);
//       setRefreshing(false);
//     }
//   };

//   const onRefresh = () => {
//     setRefreshing(true);
//     fetchFood();
//   };

//   // Helper function to translate specific text based on current language
//   const getTranslatedText = (text) => {
//     if (!text || i18n.language !== 'ta') return text;
    
//     // Tamil translations for common values from API
//     const translations = {
//       'Kidney Cancer': 'சிறுநீரக புற்றுநோய்',
//       'Breast Cancer': 'மார்பக புற்றுநோய்',
//       'Lung Cancer': 'நுரையீரல் புற்றுநோய்',
//       'BREAKFAST': t('breakfast') || 'காலை உணவு',
//       'LUNCH': t('lunch') || 'மதிய உணவு',
//       'DINNER': t('dinner') || 'இரவு உணவு',
//       'SNACK': t('snack') || 'சிற்றுண்டி',
//       'Non-veg': 'அசைவ உணவு',
//       'Veg': 'சைவ உணவு',
//       'MILD': t('mild') || 'லேசான',
//       'MODERATE': t('moderate') || 'மிதமான',
//       'SEVERE': t('severe') || 'கடுமையான',
//       'ALLERGY': 'ஒவ்வாமை',
//       'Daily': 'தினமும்',
//       'Weekly': 'வாரந்தோறும்',
//       'Monthly': 'மாதந்தோறும்',
//       'MONDAY': 'திங்கட்கிழமை',
//       'TUESDAY': 'செவ்வாய்க்கிழமை',
//       'WEDNESDAY': 'புதன்கிழமை',
//       'THURSDAY': 'வியாழக்கிழமை',
//       'FRIDAY': 'வெள்ளிக்கிழமை',
//       'SATURDAY': 'சனிக்கிழமை',
//       'SUNDAY': 'ஞாயிற்றுக்கிழமை',
//     };
    
//     return translations[text] || text;
//   };

//   const getMealTypeIcon = (mealType) => {
//     switch(mealType) {
//       case 'BREAKFAST': return '🌅';
//       case 'LUNCH': return '🍽️';
//       case 'DINNER': return '🌙';
//       case 'SNACK': return '🍎';
//       default: return '🍴';
//     }
//   };

//   const getSeverityColor = (severity) => {
//     switch(severity) {
//       case 'MILD': return '#FFA726';
//       case 'MODERATE': return '#FF7043';
//       case 'SEVERE': return '#EF5350';
//       default: return '#999';
//     }
//   };

//   if (loading) {
//     return (
//       <View style={styles.loadingContainer}>
//         <ActivityIndicator size="large" color="#2563eb" />
//         <Text style={styles.loadingText}>{t('loading') || 'Loading...'}</Text>
//       </View>
//     );
//   }

//   if (error) {
//     return (
//       <View style={styles.errorContainer}>
//         <Text style={styles.errorIcon}>⚠️</Text>
//         <Text style={styles.errorText}>{error}</Text>
//         <TouchableOpacity style={styles.retryButton} onPress={fetchFood}>
//           <Text style={styles.retryText}>{t('retry') || 'Retry'}</Text>
//         </TouchableOpacity>
//       </View>
//     );
//   }

//   if (!data) {
//     return (
//       <View style={styles.loadingContainer}>
//         <Text style={styles.errorText}>No data available</Text>
//       </View>
//     );
//   }

//   return (
//     <SafeAreaView style={styles.safeArea}>
//       <ScrollView 
//         style={styles.container} 
//         showsVerticalScrollIndicator={false}
//         refreshControl={
//           <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
//         }
//       >
        
//         {/* Header with Patient Info */}
//         {data.patient_info && (
//           <View style={styles.header}>
//             <Text style={styles.patientName}>{data.patient_info.name || 'Patient'}</Text>
//             <View style={styles.diagnosisBadge}>
//               <Text style={styles.diagnosisText}>
//                 {getTranslatedText(data.patient_info.cancer_type) || 'Cancer Patient'} 
//                 {data.patient_info.cancer_stage ? ` • ${data.patient_info.cancer_stage.replace('_', ' ')}` : ''}
//               </Text>
//             </View>
//           </View>
//         )}

//         {/* Summary Cards */}
//         {data.summary && (
//           <View style={styles.summaryContainer}>
//             <View style={styles.summaryCard}>
//               <Text style={styles.summaryNumber}>{data.summary.total_active_plans || 0}</Text>
//               <Text style={styles.summaryLabel}>{t('active_plans') || 'Active Plans'}</Text>
//             </View>
//             <View style={styles.summaryCard}>
//               <Text style={styles.summaryNumber}>{data.summary.total_restrictions || 0}</Text>
//               <Text style={styles.summaryLabel}>{t('restrictions') || 'Restrictions'}</Text>
//             </View>
//             <View style={styles.summaryCard}>
//               <Text style={styles.summaryNumber}>{data.summary.recent_logs_count || 0}</Text>
//               <Text style={styles.summaryLabel}>{t('recent_logs') || 'Recent Logs'}</Text>
//             </View>
//           </View>
//         )}

//         {/* Dietary Plans Section */}
//         {data.dietary_plans && data.dietary_plans.length > 0 && (
//           <View style={styles.section}>
//             <View style={styles.sectionHeader}>
//               <Text style={styles.sectionTitle}>📋 {t('dietary_plans') || 'Dietary Plans'}</Text>
//               <Text style={styles.sectionCount}>{data.dietary_plans.length}</Text>
//             </View>
//             {data.dietary_plans.map((plan, index) => (
//               <View key={plan.plan_id || index} style={styles.card}>
//                 <View style={styles.cardHeader}>
//                   <Text style={styles.mealTypeIcon}>{getMealTypeIcon(plan.meal_type)}</Text>
//                   <View style={styles.cardHeaderText}>
//                     <Text style={styles.foodName}>
//                       {getTranslatedText(plan.food_item?.name) || 'Unknown Food'}
//                     </Text>
//                     <Text style={styles.mealType}>
//                       {getTranslatedText(plan.meal_type) || 'Unknown Meal'}
//                     </Text>
//                   </View>
//                   {plan.is_active && (
//                     <View style={styles.activeBadge}>
//                       <Text style={styles.activeText}>{t('active') || 'Active'}</Text>
//                     </View>
//                   )}
//                 </View>
//                 <View style={styles.cardDetails}>
//                   <Text style={styles.detailText}>📊 {t('quantity') || 'Quantity'}: {plan.quantity || 'N/A'}</Text>
//                   <Text style={styles.detailText}>⏰ {t('time') || 'Time'}: {plan.timing?.substring(0, 5) || 'N/A'}</Text>
//                   <Text style={styles.detailText}>📅 {t('frequency') || 'Frequency'}: {getTranslatedText(plan.frequency) || 'N/A'}</Text>
//                   <Text style={styles.detailText}>📆 {plan.start_date || 'N/A'} → {plan.end_date || 'N/A'}</Text>
//                   {plan.instructions && (
//                     <Text style={styles.instructionText}>📝 {t('instructions') || 'Instructions'}: {getTranslatedText(plan.instructions)}</Text>
//                   )}
//                   <Text style={styles.doctorText}>👨‍⚕️ {t('prescribed_by') || 'Prescribed by'}: Dr. {plan.doctor?.name || 'Unknown'}</Text>
//                 </View>
//               </View>
//             ))}
//           </View>
//         )}

//         {/* Recent Food Logs Section */}
//         {data.recent_food_logs && data.recent_food_logs.length > 0 && (
//           <View style={styles.section}>
//             <View style={styles.sectionHeader}>
//               <Text style={styles.sectionTitle}>📝 {t('recent_logs') || 'Recent Logs'}</Text>
//               <Text style={styles.sectionCount}>{data.recent_food_logs.length}</Text>
//             </View>
//             {data.recent_food_logs.map((log, index) => (
//               <View key={log.log_id || index} style={styles.card}>
//                 <View style={styles.cardHeader}>
//                   <Text style={styles.mealTypeIcon}>{getMealTypeIcon(log.meal_type)}</Text>
//                   <View style={styles.cardHeaderText}>
//                     <Text style={styles.foodName}>
//                       {getTranslatedText(log.food_item?.name) || 'Unknown Food'}
//                     </Text>
//                     <Text style={styles.mealType}>
//                       {getTranslatedText(log.meal_type) || 'Unknown Meal'}
//                     </Text>
//                   </View>
//                   {log.symptom_severity && (
//                     <View style={[styles.severityBadge, { backgroundColor: getSeverityColor(log.symptom_severity) }]}>
//                       <Text style={styles.severityText}>{getTranslatedText(log.symptom_severity)}</Text>
//                     </View>
//                   )}
//                 </View>
//                 <View style={styles.cardDetails}>
//                   <Text style={styles.detailText}>🍽️ {t('quantity') || 'Quantity'}: {log.quantity_consumed || 'N/A'}</Text>
//                   <Text style={styles.detailText}>🕒 {t('consumed_at') || 'Consumed at'}: {log.consumed_at ? new Date(log.consumed_at).toLocaleString() : 'N/A'}</Text>
//                   {log.symptoms_experienced && (
//                     <Text style={styles.detailText}>🤒 {t('symptoms') || 'Symptoms'}: {getTranslatedText(log.symptoms_experienced)}</Text>
//                   )}
//                   {log.notes && (
//                     <Text style={styles.noteText}>💡 {t('notes') || 'Notes'}: {getTranslatedText(log.notes)}</Text>
//                   )}
//                 </View>
//               </View>
//             ))}
//           </View>
//         )}

//         {/* Dietary Restrictions Section */}
//         {data.dietary_restrictions && data.dietary_restrictions.length > 0 && (
//           <View style={styles.section}>
//             <View style={styles.sectionHeader}>
//               <Text style={styles.sectionTitle}>⚠️ {t('dietary_restrictions') || 'Dietary Restrictions'}</Text>
//               <Text style={styles.sectionCount}>{data.dietary_restrictions.length}</Text>
//             </View>
//             {data.dietary_restrictions.map((restriction, index) => (
//               <View key={restriction.restriction_id || index} style={[styles.card, styles.restrictionCard]}>
//                 <View style={styles.cardHeader}>
//                   <Text style={styles.restrictionType}>
//                     {getTranslatedText(restriction.restriction_type) || 'Restriction'}
//                   </Text>
//                   <View style={[styles.severityBadge, { backgroundColor: getSeverityColor(restriction.severity) }]}>
//                     <Text style={styles.severityText}>{getTranslatedText(restriction.severity) || 'N/A'}</Text>
//                   </View>
//                 </View>
//                 <View style={styles.cardDetails}>
//                   <Text style={styles.detailText}>📝 {getTranslatedText(restriction.description) || 'No description'}</Text>
//                   {restriction.notes && (
//                     <Text style={styles.noteText}>💡 {t('notes') || 'Notes'}: {getTranslatedText(restriction.notes)}</Text>
//                   )}
//                   <Text style={styles.detailText}>📅 {t('diagnosed_date') || 'Diagnosed Date'}: {restriction.diagnosed_date || 'N/A'}</Text>
//                 </View>
//               </View>
//             ))}
//           </View>
//         )}

//         {/* Meal Plans Section */}
//         {data.meal_plans && data.meal_plans.length > 0 && (
//           <View style={styles.section}>
//             <View style={styles.sectionHeader}>
//               <Text style={styles.sectionTitle}>📅 {t('meal_plans') || 'Meal Plans'}</Text>
//               <Text style={styles.sectionCount}>{data.meal_plans.length}</Text>
//             </View>
//             {data.meal_plans.map((plan, index) => (
//               <View key={plan.meal_plan_id || index} style={styles.card}>
//                 <View style={styles.cardHeader}>
//                   <Text style={styles.planName}>{getTranslatedText(plan.name) || 'Meal Plan'}</Text>
//                   <View style={styles.activeBadge}>
//                     <Text style={styles.activeText}>{t('active') || 'Active'}</Text>
//                   </View>
//                 </View>
//                 <View style={styles.cardDetails}>
//                   <Text style={styles.detailText}>📆 {plan.start_date || 'N/A'} → {plan.end_date || 'N/A'}</Text>
//                   <Text style={styles.detailText}>📌 {getTranslatedText(plan.weekday) || 'N/A'} • {getTranslatedText(plan.meal_type) || 'N/A'}</Text>
//                   <View style={styles.nutritionContainer}>
//                     <Text style={styles.nutritionText}>🔥 {t('total_calories') || 'Calories'}: {plan.total_calories || 0}</Text>
//                     <Text style={styles.nutritionText}>💪 {t('total_protein') || 'Protein'}: {plan.total_protein || 0}g</Text>
//                     <Text style={styles.nutritionText}>🍚 {t('total_carbs') || 'Carbs'}: {plan.total_carbs || 0}g</Text>
//                     <Text style={styles.nutritionText}>🥑 {t('total_fat') || 'Fat'}: {plan.total_fat || 0}g</Text>
//                   </View>
//                   {plan.food_items && plan.food_items.map((item, idx) => (
//                     <Text key={idx} style={styles.detailText}>🍽️ {t('quantity') || 'Quantity'}: {item.quantity || 'N/A'}</Text>
//                   ))}
//                   {plan.instructions && (
//                     <Text style={styles.instructionText}>📝 {t('instructions') || 'Instructions'}: {getTranslatedText(plan.instructions)}</Text>
//                   )}
//                 </View>
//               </View>
//             ))}
//           </View>
//         )}

//         {/* Recommended Foods */}
//         {data.recommended_foods && data.recommended_foods.length > 0 && (
//           <View style={styles.section}>
//             <Text style={styles.sectionTitle}>✅ {t('recommended_foods') || 'Recommended Foods'}</Text>
//             {data.recommended_foods.map((food, idx) => (
//               <View key={idx} style={styles.simpleCard}>
//                 <Text style={styles.simpleText}>• {getTranslatedText(food)}</Text>
//               </View>
//             ))}
//           </View>
//         )}

//         {/* Foods to Avoid */}
//         {data.foods_to_avoid && data.foods_to_avoid.length > 0 && (
//           <View style={styles.section}>
//             <Text style={styles.sectionTitle}>🚫 {t('foods_to_avoid') || 'Foods to Avoid'}</Text>
//             {data.foods_to_avoid.map((food, idx) => (
//               <View key={idx} style={styles.simpleCard}>
//                 <Text style={styles.simpleText}>• {getTranslatedText(food)}</Text>
//               </View>
//             ))}
//           </View>
//         )}

//       </ScrollView>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   safeArea: {
//     flex: 1,
//     backgroundColor: '#F5F5F5',
//   },
//   container: {
//     flex: 1,
//     padding: 16,
//   },
//   loadingContainer: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: '#F5F5F5',
//   },
//   loadingText: {
//     marginTop: 12,
//     fontSize: 16,
//     color: '#666',
//   },
//   errorContainer: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: '#F5F5F5',
//     padding: 20,
//   },
//   errorIcon: {
//     fontSize: 48,
//     marginBottom: 16,
//   },
//   errorText: {
//     fontSize: 16,
//     color: '#EF5350',
//     textAlign: 'center',
//     marginBottom: 20,
//   },
//   retryButton: {
//     backgroundColor: '#2563eb',
//     paddingHorizontal: 24,
//     paddingVertical: 12,
//     borderRadius: 8,
//   },
//   retryText: {
//     color: '#FFFFFF',
//     fontSize: 16,
//     fontWeight: '600',
//   },
//   header: {
//     backgroundColor: '#FFFFFF',
//     borderRadius: 12,
//     padding: 20,
//     marginBottom: 16,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 4,
//     elevation: 3,
//   },
//   patientName: {
//     fontSize: 24,
//     fontWeight: 'bold',
//     color: '#2C3E50',
//     marginBottom: 8,
//   },
//   diagnosisBadge: {
//     backgroundColor: '#E8F4FD',
//     paddingHorizontal: 12,
//     paddingVertical: 6,
//     borderRadius: 20,
//     alignSelf: 'flex-start',
//   },
//   diagnosisText: {
//     color: '#3498DB',
//     fontSize: 14,
//     fontWeight: '500',
//   },
//   summaryContainer: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     marginBottom: 20,
//   },
//   summaryCard: {
//     flex: 1,
//     backgroundColor: '#FFFFFF',
//     borderRadius: 12,
//     padding: 16,
//     marginHorizontal: 4,
//     alignItems: 'center',
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.1,
//     shadowRadius: 2,
//     elevation: 2,
//   },
//   summaryNumber: {
//     fontSize: 24,
//     fontWeight: 'bold',
//     color: '#3498DB',
//   },
//   summaryLabel: {
//     fontSize: 12,
//     color: '#7F8C8D',
//     marginTop: 4,
//   },
//   section: {
//     marginBottom: 24,
//   },
//   sectionHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 12,
//   },
//   sectionTitle: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     color: '#2C3E50',
//   },
//   sectionCount: {
//     fontSize: 14,
//     color: '#7F8C8D',
//     backgroundColor: '#ECF0F1',
//     paddingHorizontal: 8,
//     paddingVertical: 2,
//     borderRadius: 12,
//   },
//   card: {
//     backgroundColor: '#FFFFFF',
//     borderRadius: 12,
//     padding: 16,
//     marginBottom: 12,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 4,
//     elevation: 2,
//   },
//   restrictionCard: {
//     borderLeftWidth: 4,
//     borderLeftColor: '#EF5350',
//   },
//   cardHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginBottom: 12,
//   },
//   cardHeaderText: {
//     flex: 1,
//   },
//   mealTypeIcon: {
//     fontSize: 28,
//     marginRight: 12,
//   },
//   foodName: {
//     fontSize: 16,
//     fontWeight: 'bold',
//     color: '#2C3E50',
//   },
//   mealType: {
//     fontSize: 12,
//     color: '#7F8C8D',
//     marginTop: 2,
//   },
//   activeBadge: {
//     backgroundColor: '#2ECC71',
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 6,
//   },
//   activeText: {
//     color: '#FFFFFF',
//     fontSize: 10,
//     fontWeight: 'bold',
//   },
//   severityBadge: {
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 6,
//   },
//   severityText: {
//     color: '#FFFFFF',
//     fontSize: 10,
//     fontWeight: 'bold',
//   },
//   cardDetails: {
//     borderTopWidth: 1,
//     borderTopColor: '#ECF0F1',
//     paddingTop: 12,
//   },
//   detailText: {
//     fontSize: 14,
//     color: '#34495E',
//     marginBottom: 6,
//   },
//   instructionText: {
//     fontSize: 14,
//     color: '#3498DB',
//     fontStyle: 'italic',
//     marginBottom: 6,
//   },
//   noteText: {
//     fontSize: 14,
//     color: '#E67E22',
//     marginBottom: 6,
//   },
//   doctorText: {
//     fontSize: 12,
//     color: '#95A5A6',
//     marginTop: 4,
//   },
//   restrictionType: {
//     fontSize: 16,
//     fontWeight: 'bold',
//     color: '#EF5350',
//     flex: 1,
//   },
//   planName: {
//     fontSize: 16,
//     fontWeight: 'bold',
//     color: '#2C3E50',
//     flex: 1,
//   },
//   nutritionContainer: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     marginTop: 8,
//     marginBottom: 8,
//   },
//   nutritionText: {
//     fontSize: 12,
//     color: '#7F8C8D',
//     marginRight: 12,
//     marginBottom: 4,
//   },
//   simpleCard: {
//     backgroundColor: '#FFFFFF',
//     borderRadius: 8,
//     padding: 12,
//     marginBottom: 8,
//   },
//   simpleText: {
//     fontSize: 14,
//     color: '#34495E',
//   },
// });

import { View, Text, FlatList, StyleSheet, ScrollView, SafeAreaView, RefreshControl, ActivityIndicator, TouchableOpacity } from "react-native";
import { useEffect, useState } from "react";
import { getPatientFood } from "../Services/authService";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useTranslation } from "react-i18next";

export default function Food() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const { t, i18n } = useTranslation();

  // Check storage for patientId when component mounts
  useEffect(() => {
    const checkPatientId = async () => {
      const id = await AsyncStorage.getItem("patientId");
      console.log("Current patientId in storage:", id);
      if (!id || id === 'undefined' || id === 'null') {
        console.warn("No valid patientId found in AsyncStorage!");
        setError("Patient ID not found. Please login again.");
        setLoading(false);
      }
    };
    checkPatientId();
  }, []);

  useEffect(() => {
    fetchFood();
  }, [i18n.language]);

  const fetchFood = async () => {
    try {
      setLoading(true);
      setError(null);
      const patientId = await AsyncStorage.getItem("patientId");
      
      console.log("Fetching food data for patient:", patientId);
      
      // ✅ Add validation - Check if patientId exists
      if (!patientId || patientId === 'undefined' || patientId === 'null' || patientId === '') {
        console.error("No valid patientId found in storage");
        setError("Patient ID not found. Please login again.");
        setLoading(false);
        return;
      }
      
      const response = await getPatientFood(patientId);
      
      console.log("Food API Response:", response);
      
      // Handle response structure
      let foodData = response;
      if (response && response.data) {
        foodData = response.data;
      }
      
      setData(foodData);
    } catch (err) {
      console.log("Error fetching food data:", err);
      setError(err.message || "Failed to load food data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchFood();
  };

  // Helper function to translate specific text based on current language
  const getTranslatedText = (text) => {
    if (!text || i18n.language !== 'ta') return text;
    
    // Tamil translations for common values from API
    const translations = {
      'Kidney Cancer': 'சிறுநீரக புற்றுநோய்',
      'Breast Cancer': 'மார்பக புற்றுநோய்',
      'Lung Cancer': 'நுரையீரல் புற்றுநோய்',
      'BREAKFAST': t('breakfast') || 'காலை உணவு',
      'LUNCH': t('lunch') || 'மதிய உணவு',
      'DINNER': t('dinner') || 'இரவு உணவு',
      'SNACK': t('snack') || 'சிற்றுண்டி',
      'Non-veg': 'அசைவ உணவு',
      'Veg': 'சைவ உணவு',
      'MILD': t('mild') || 'லேசான',
      'MODERATE': t('moderate') || 'மிதமான',
      'SEVERE': t('severe') || 'கடுமையான',
      'ALLERGY': 'ஒவ்வாமை',
      'Daily': 'தினமும்',
      'Weekly': 'வாரந்தோறும்',
      'Monthly': 'மாதந்தோறும்',
      'MONDAY': 'திங்கட்கிழமை',
      'TUESDAY': 'செவ்வாய்க்கிழமை',
      'WEDNESDAY': 'புதன்கிழமை',
      'THURSDAY': 'வியாழக்கிழமை',
      'FRIDAY': 'வெள்ளிக்கிழமை',
      'SATURDAY': 'சனிக்கிழமை',
      'SUNDAY': 'ஞாயிற்றுக்கிழமை',
    };
    
    return translations[text] || text;
  };

  const getMealTypeIcon = (mealType) => {
    switch(mealType) {
      case 'BREAKFAST': return '🌅';
      case 'LUNCH': return '🍽️';
      case 'DINNER': return '🌙';
      case 'SNACK': return '🍎';
      default: return '🍴';
    }
  };

  const getSeverityColor = (severity) => {
    switch(severity) {
      case 'MILD': return '#FFA726';
      case 'MODERATE': return '#FF7043';
      case 'SEVERE': return '#EF5350';
      default: return '#999';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>{t('loading') || 'Loading...'}</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchFood}>
          <Text style={styles.retryText}>{t('retry') || 'Retry'}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>No data available</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView 
        style={styles.container} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        
        {/* Header with Patient Info */}
        {data.patient_info && (
          <View style={styles.header}>
            <Text style={styles.patientName}>{data.patient_info.name || 'Patient'}</Text>
            <View style={styles.diagnosisBadge}>
              <Text style={styles.diagnosisText}>
                {getTranslatedText(data.patient_info.cancer_type) || 'Cancer Patient'} 
                {data.patient_info.cancer_stage ? ` • ${data.patient_info.cancer_stage.replace('_', ' ')}` : ''}
              </Text>
            </View>
          </View>
        )}

        {/* Summary Cards */}
        {data.summary && (
          <View style={styles.summaryContainer}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryNumber}>{data.summary.total_active_plans || 0}</Text>
              <Text style={styles.summaryLabel}>{t('active_plans') || 'Active Plans'}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryNumber}>{data.summary.total_restrictions || 0}</Text>
              <Text style={styles.summaryLabel}>{t('restrictions') || 'Restrictions'}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryNumber}>{data.summary.recent_logs_count || 0}</Text>
              <Text style={styles.summaryLabel}>{t('recent_logs') || 'Recent Logs'}</Text>
            </View>
          </View>
        )}

        {/* Dietary Plans Section */}
        {data.dietary_plans && data.dietary_plans.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>📋 {t('dietary_plans') || 'Dietary Plans'}</Text>
              <Text style={styles.sectionCount}>{data.dietary_plans.length}</Text>
            </View>
            {data.dietary_plans.map((plan, index) => (
              <View key={plan.plan_id || index} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.mealTypeIcon}>{getMealTypeIcon(plan.meal_type)}</Text>
                  <View style={styles.cardHeaderText}>
                    <Text style={styles.foodName}>
                      {getTranslatedText(plan.food_item?.name) || 'Unknown Food'}
                    </Text>
                    <Text style={styles.mealType}>
                      {getTranslatedText(plan.meal_type) || 'Unknown Meal'}
                    </Text>
                  </View>
                  {plan.is_active && (
                    <View style={styles.activeBadge}>
                      <Text style={styles.activeText}>{t('active') || 'Active'}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.cardDetails}>
                  <Text style={styles.detailText}>📊 {t('quantity') || 'Quantity'}: {plan.quantity || 'N/A'}</Text>
                  <Text style={styles.detailText}>⏰ {t('time') || 'Time'}: {plan.timing?.substring(0, 5) || 'N/A'}</Text>
                  <Text style={styles.detailText}>📅 {t('frequency') || 'Frequency'}: {getTranslatedText(plan.frequency) || 'N/A'}</Text>
                  <Text style={styles.detailText}>📆 {plan.start_date || 'N/A'} → {plan.end_date || 'N/A'}</Text>
                  {plan.instructions && (
                    <Text style={styles.instructionText}>📝 {t('instructions') || 'Instructions'}: {getTranslatedText(plan.instructions)}</Text>
                  )}
                  <Text style={styles.doctorText}>👨‍⚕️ {t('prescribed_by') || 'Prescribed by'}: Dr. {plan.doctor?.name || 'Unknown'}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Recent Food Logs Section */}
        {data.recent_food_logs && data.recent_food_logs.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>📝 {t('recent_logs') || 'Recent Logs'}</Text>
              <Text style={styles.sectionCount}>{data.recent_food_logs.length}</Text>
            </View>
            {data.recent_food_logs.map((log, index) => (
              <View key={log.log_id || index} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.mealTypeIcon}>{getMealTypeIcon(log.meal_type)}</Text>
                  <View style={styles.cardHeaderText}>
                    <Text style={styles.foodName}>
                      {getTranslatedText(log.food_item?.name) || 'Unknown Food'}
                    </Text>
                    <Text style={styles.mealType}>
                      {getTranslatedText(log.meal_type) || 'Unknown Meal'}
                    </Text>
                  </View>
                  {log.symptom_severity && (
                    <View style={[styles.severityBadge, { backgroundColor: getSeverityColor(log.symptom_severity) }]}>
                      <Text style={styles.severityText}>{getTranslatedText(log.symptom_severity)}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.cardDetails}>
                  <Text style={styles.detailText}>🍽️ {t('quantity') || 'Quantity'}: {log.quantity_consumed || 'N/A'}</Text>
                  <Text style={styles.detailText}>🕒 {t('consumed_at') || 'Consumed at'}: {log.consumed_at ? new Date(log.consumed_at).toLocaleString() : 'N/A'}</Text>
                  {log.symptoms_experienced && (
                    <Text style={styles.detailText}>🤒 {t('symptoms') || 'Symptoms'}: {getTranslatedText(log.symptoms_experienced)}</Text>
                  )}
                  {log.notes && (
                    <Text style={styles.noteText}>💡 {t('notes') || 'Notes'}: {getTranslatedText(log.notes)}</Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Dietary Restrictions Section */}
        {data.dietary_restrictions && data.dietary_restrictions.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>⚠️ {t('dietary_restrictions') || 'Dietary Restrictions'}</Text>
              <Text style={styles.sectionCount}>{data.dietary_restrictions.length}</Text>
            </View>
            {data.dietary_restrictions.map((restriction, index) => (
              <View key={restriction.restriction_id || index} style={[styles.card, styles.restrictionCard]}>
                <View style={styles.cardHeader}>
                  <Text style={styles.restrictionType}>
                    {getTranslatedText(restriction.restriction_type) || 'Restriction'}
                  </Text>
                  <View style={[styles.severityBadge, { backgroundColor: getSeverityColor(restriction.severity) }]}>
                    <Text style={styles.severityText}>{getTranslatedText(restriction.severity) || 'N/A'}</Text>
                  </View>
                </View>
                <View style={styles.cardDetails}>
                  <Text style={styles.detailText}>📝 {getTranslatedText(restriction.description) || 'No description'}</Text>
                  {restriction.notes && (
                    <Text style={styles.noteText}>💡 {t('notes') || 'Notes'}: {getTranslatedText(restriction.notes)}</Text>
                  )}
                  <Text style={styles.detailText}>📅 {t('diagnosed_date') || 'Diagnosed Date'}: {restriction.diagnosed_date || 'N/A'}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Meal Plans Section */}
        {data.meal_plans && data.meal_plans.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>📅 {t('meal_plans') || 'Meal Plans'}</Text>
              <Text style={styles.sectionCount}>{data.meal_plans.length}</Text>
            </View>
            {data.meal_plans.map((plan, index) => (
              <View key={plan.meal_plan_id || index} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.planName}>{getTranslatedText(plan.name) || 'Meal Plan'}</Text>
                  <View style={styles.activeBadge}>
                    <Text style={styles.activeText}>{t('active') || 'Active'}</Text>
                  </View>
                </View>
                <View style={styles.cardDetails}>
                  <Text style={styles.detailText}>📆 {plan.start_date || 'N/A'} → {plan.end_date || 'N/A'}</Text>
                  <Text style={styles.detailText}>📌 {getTranslatedText(plan.weekday) || 'N/A'} • {getTranslatedText(plan.meal_type) || 'N/A'}</Text>
                  <View style={styles.nutritionContainer}>
                    <Text style={styles.nutritionText}>🔥 {t('total_calories') || 'Calories'}: {plan.total_calories || 0}</Text>
                    <Text style={styles.nutritionText}>💪 {t('total_protein') || 'Protein'}: {plan.total_protein || 0}g</Text>
                    <Text style={styles.nutritionText}>🍚 {t('total_carbs') || 'Carbs'}: {plan.total_carbs || 0}g</Text>
                    <Text style={styles.nutritionText}>🥑 {t('total_fat') || 'Fat'}: {plan.total_fat || 0}g</Text>
                  </View>
                  {plan.food_items && plan.food_items.map((item, idx) => (
                    <Text key={idx} style={styles.detailText}>🍽️ {t('quantity') || 'Quantity'}: {item.quantity || 'N/A'}</Text>
                  ))}
                  {plan.instructions && (
                    <Text style={styles.instructionText}>📝 {t('instructions') || 'Instructions'}: {getTranslatedText(plan.instructions)}</Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Recommended Foods */}
        {data.recommended_foods && data.recommended_foods.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>✅ {t('recommended_foods') || 'Recommended Foods'}</Text>
            {data.recommended_foods.map((food, idx) => (
              <View key={idx} style={styles.simpleCard}>
                <Text style={styles.simpleText}>• {getTranslatedText(food)}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Foods to Avoid */}
        {data.foods_to_avoid && data.foods_to_avoid.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🚫 {t('foods_to_avoid') || 'Foods to Avoid'}</Text>
            {data.foods_to_avoid.map((food, idx) => (
              <View key={idx} style={styles.simpleCard}>
                <Text style={styles.simpleText}>• {getTranslatedText(food)}</Text>
              </View>
            ))}
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  container: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    padding: 20,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 16,
    color: '#EF5350',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  patientName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 8,
  },
  diagnosisBadge: {
    backgroundColor: '#E8F4FD',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  diagnosisText: {
    color: '#3498DB',
    fontSize: 14,
    fontWeight: '500',
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 4,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  summaryNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#3498DB',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#7F8C8D',
    marginTop: 4,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2C3E50',
  },
  sectionCount: {
    fontSize: 14,
    color: '#7F8C8D',
    backgroundColor: '#ECF0F1',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  restrictionCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#EF5350',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardHeaderText: {
    flex: 1,
  },
  mealTypeIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  foodName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2C3E50',
  },
  mealType: {
    fontSize: 12,
    color: '#7F8C8D',
    marginTop: 2,
  },
  activeBadge: {
    backgroundColor: '#2ECC71',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  activeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  severityText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  cardDetails: {
    borderTopWidth: 1,
    borderTopColor: '#ECF0F1',
    paddingTop: 12,
  },
  detailText: {
    fontSize: 14,
    color: '#34495E',
    marginBottom: 6,
  },
  instructionText: {
    fontSize: 14,
    color: '#3498DB',
    fontStyle: 'italic',
    marginBottom: 6,
  },
  noteText: {
    fontSize: 14,
    color: '#E67E22',
    marginBottom: 6,
  },
  doctorText: {
    fontSize: 12,
    color: '#95A5A6',
    marginTop: 4,
  },
  restrictionType: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#EF5350',
    flex: 1,
  },
  planName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2C3E50',
    flex: 1,
  },
  nutritionContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    marginBottom: 8,
  },
  nutritionText: {
    fontSize: 12,
    color: '#7F8C8D',
    marginRight: 12,
    marginBottom: 4,
  },
  simpleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  simpleText: {
    fontSize: 14,
    color: '#34495E',
  },
});