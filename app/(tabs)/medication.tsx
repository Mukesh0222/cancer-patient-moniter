import { View, Text, StyleSheet, ScrollView, SafeAreaView, ActivityIndicator, RefreshControl, TouchableOpacity, Modal } from "react-native";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getMedicationsByPatientId, translateToTamil } from "../Services/authService";
import { useTranslation } from "react-i18next";

export default function Medication() {
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [medications, setMedications] = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [showRecordSelector, setShowRecordSelector] = useState(false);
  const { t, i18n } = useTranslation();

  useEffect(() => {
    fetchMedicalRecords();
  }, [i18n.language]);

  const fetchMedicalRecords = async () => {
    try {
      setLoading(true);
      const patientId = await AsyncStorage.getItem("patientId");
      
      console.log("Patient ID:", patientId);
      
      if (!patientId) {
        throw new Error("Patient ID not found");
      }
      
      // Call the API
      const response = await getMedicationsByPatientId(patientId);
      
      console.log("API Response:", response);
      
      // Extract data from response
      let data = response;
      
      // Your response has { success: true, data: { ... } } or { success: true, data: [...] }
      if (response && response.success === true) {
        if (response.data && Array.isArray(response.data)) {
          // New format: multiple records
          data = response.data;
        } else if (response.data && !Array.isArray(response.data)) {
          // Old format: single record
          data = [response.data];
        } else if (Array.isArray(response)) {
          data = response;
        } else {
          data = [];
        }
      }
      
      console.log("Extracted data:", data);
      console.log("Number of records:", data.length);
      
      if (data && data.length > 0) {
        setMedicalRecords(data);
        
        // Select the most recent record or the one with treatments/medications
        let defaultRecord = data[data.length - 1]; // Latest record
        
        // Or select record that has treatments or medications
        const recordWithData = data.find(record => 
          (record.treatments && record.treatments.length > 0) || 
          (record.medications && record.medications.length > 0)
        );
        
        if (recordWithData) {
          defaultRecord = recordWithData;
        }
        
        setSelectedRecord(defaultRecord);
        processRecordData(defaultRecord);
      } else {
        setMedicalRecords([]);
        setSelectedRecord(null);
        setMedications([]);
        setTreatments([]);
      }
      
      setError(null);
      
    } catch (err) {
      console.error("Error fetching medical records:", err);
      setError(err.message || "Failed to load medical records");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const processRecordData = async (record) => {
    if (!record) {
      setMedications([]);
      setTreatments([]);
      return;
    }
    
    // Extract medications and treatments
    let medicationsList = record.medications || [];
    let treatmentsList = record.treatments || [];
    
    console.log("Processing record:", record.medical_record_id);
    console.log("Medications count:", medicationsList.length);
    console.log("Treatments count:", treatmentsList.length);
    
    // Translate if Tamil language is selected
    if (i18n.language === "ta") {
      medicationsList = await translateMedications(medicationsList);
      treatmentsList = await translateTreatments(treatmentsList);
    }
    
    setMedications(medicationsList);
    setTreatments(treatmentsList);
  };

  const handleRecordChange = async (record) => {
    setSelectedRecord(record);
    setShowRecordSelector(false);
    
    // Reset and load new record data
    setMedications([]);
    setTreatments([]);
    
    // Process the selected record
    let medicationsList = record.medications || [];
    let treatmentsList = record.treatments || [];
    
    if (i18n.language === "ta") {
      medicationsList = await translateMedications(medicationsList);
      treatmentsList = await translateTreatments(treatmentsList);
    }
    
    setMedications(medicationsList);
    setTreatments(treatmentsList);
  };

  const translateMedications = async (medicationsList) => {
    try {
      const translatedMeds = [];
      for (let med of medicationsList) {
        const translatedMed = { ...med };
        
        if (med.medication_name) {
          translatedMed.medication_name = await translateToTamil(med.medication_name);
        }
        if (med.dosage) {
          translatedMed.dosage = await translateToTamil(med.dosage);
        }
        if (med.notes) {
          translatedMed.notes = await translateToTamil(med.notes);
        }
        if (med.frequency) {
          translatedMed.frequency = translateFrequency(med.frequency);
        }
        
        translatedMeds.push(translatedMed);
      }
      return translatedMeds;
    } catch (err) {
      console.log("Translation error:", err);
      return medicationsList;
    }
  };

  const translateTreatments = async (treatmentsList) => {
    try {
      const translatedTreatments = [];
      for (let treatment of treatmentsList) {
        const translatedTreatment = { ...treatment };
        
        if (treatment.treatment_name) {
          translatedTreatment.treatment_name = await translateToTamil(treatment.treatment_name);
        }
        if (treatment.treatment_type) {
          translatedTreatment.treatment_type = await translateToTamil(treatment.treatment_type);
        }
        if (treatment.notes && treatment.notes !== "................") {
          translatedTreatment.notes = await translateToTamil(treatment.notes);
        }
        if (treatment.status) {
          translatedTreatment.status = translateStatus(treatment.status);
        }
        
        translatedTreatments.push(translatedTreatment);
      }
      return translatedTreatments;
    } catch (err) {
      console.log("Translation error:", err);
      return treatmentsList;
    }
  };

  const translateFrequency = (frequency) => {
    const frequencyMap = {
      'ONCE': 'ஒரு நாளைக்கு ஒருமுறை',
      'TWICE': 'ஒரு நாளைக்கு இரண்டு முறை',
      'THRICE': 'ஒரு நாளைக்கு மூன்று முறை',
      'FOUR_TIMES': 'ஒரு நாளைக்கு நான்கு முறை',
    };
    
    if (i18n.language === "ta" && frequencyMap[frequency]) {
      return frequencyMap[frequency];
    }
    return frequency;
  };

  const translateStatus = (status) => {
    const statusMap = {
      'ONGOING': 'நடைபெறுகிறது',
      'COMPLETED': 'முடிந்தது',
      'PLANNED': 'திட்டமிடப்பட்டது',
    };
    
    if (i18n.language === "ta" && statusMap[status]) {
      return statusMap[status];
    }
    return status;
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchMedicalRecords();
  };

  const getStatusColor = (status) => {
    const originalStatus = status === 'நடைபெறுகிறது' ? 'ONGOING' : 
                          status === 'முடிந்தது' ? 'COMPLETED' : 
                          status === 'திட்டமிடப்பட்டது' ? 'PLANNED' : status;
    
    switch(originalStatus) {
      case 'ONGOING': return '#FF9800';
      case 'COMPLETED': return '#4CAF50';
      case 'PLANNED': return '#2196F3';
      default: return '#9E9E9E';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString(i18n.language === 'ta' ? 'ta-IN' : 'en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const getCancerStageLabel = (stage) => {
    const stageMap = {
      'STAGE_0': 'Stage 0',
      'STAGE_1': 'Stage I',
      'STAGE_2': 'Stage II',
      'STAGE_3': 'Stage III',
      'STAGE_4': 'Stage IV',
    };
    
    if (i18n.language === 'ta') {
      const taStageMap = {
        'STAGE_0': 'நிலை 0',
        'STAGE_1': 'நிலை I',
        'STAGE_2': 'நிலை II',
        'STAGE_3': 'நிலை III',
        'STAGE_4': 'நிலை IV',
      };
      return taStageMap[stage] || stage;
    }
    
    return stageMap[stage] || stage;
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
        <TouchableOpacity style={styles.retryButton} onPress={fetchMedicalRecords}>
          <Text style={styles.retryText}>{t('retry') || 'Retry'}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!selectedRecord && medicalRecords.length === 0) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorIcon}>📋</Text>
        <Text style={styles.errorText}>No medical records found</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchMedicalRecords}>
          <Text style={styles.retryText}>{t('retry') || 'Retry'}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const currentRecord = selectedRecord || (medicalRecords[0] || null);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView 
        style={styles.container} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        
        {/* Patient Header */}
        {currentRecord && currentRecord.patient && (
          <View style={styles.header}>
            <Text style={styles.patientName}>
              {currentRecord.patient.first_name} {currentRecord.patient.last_name}
            </Text>
            <Text style={styles.patientNo}>{t('patient_no') || 'Patient No'}: {currentRecord.patient.patient_no}</Text>
            
            {/* Medical Record Selector - if multiple records */}
            {medicalRecords.length > 1 && (
              <TouchableOpacity 
                style={styles.recordSelector}
                onPress={() => setShowRecordSelector(true)}
              >
                <Text style={styles.recordSelectorText}>
                  📋 {t('medical_record') || 'Medical Record'} #{currentRecord.medical_record_id} ▼
                </Text>
              </TouchableOpacity>
            )}
            
            {/* Cancer Type and Stage */}
            <View style={styles.diagnosisContainer}>
              {currentRecord.cancer_type && (
                <View style={styles.diagnosisBadge}>
                  <Text style={styles.diagnosisText}>
                    {currentRecord.cancer_type.name} - {getCancerStageLabel(currentRecord.cancer_stage)}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Quick Info Cards */}
        {currentRecord && (
          <View style={styles.infoGrid}>
            <View style={styles.infoCard}>
              <Text style={styles.infoIcon}>📅</Text>
              <Text style={styles.infoLabel}>{t('diagnosis_date') || 'Diagnosis Date'}</Text>
              <Text style={styles.infoValue}>{formatDate(currentRecord.diagnosis_date)}</Text>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoIcon}>🏥</Text>
              <Text style={styles.infoLabel}>{t('hospital') || 'Hospital'}</Text>
              <Text style={styles.infoValue}>{currentRecord.hospital_name || 'N/A'}</Text>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoIcon}>🩸</Text>
              <Text style={styles.infoLabel}>{t('blood_group') || 'Blood Group'}</Text>
              <Text style={styles.infoValue}>{currentRecord.patient?.blood_group || 'N/A'}</Text>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoIcon}>👩‍⚕️</Text>
              <Text style={styles.infoLabel}>{t('assigned_nurse') || 'Assigned Nurse'}</Text>
              <Text style={styles.infoValue}>{currentRecord.assigned_nurse?.name || 'N/A'}</Text>
            </View>
          </View>
        )}

        {/* Doctor Info */}
        {currentRecord && currentRecord.treating_doctor && (
          <View style={styles.doctorCard}>
            <Text style={styles.doctorIcon}>👨‍⚕️</Text>
            <View style={styles.doctorInfo}>
              <Text style={styles.doctorLabel}>{t('treating_doctor') || 'Treating Doctor'}</Text>
              <Text style={styles.doctorName}>
                Dr. {currentRecord.treating_doctor.first_name} {currentRecord.treating_doctor.last_name}
              </Text>
              <Text style={styles.doctorSpecialization}>
                {currentRecord.treating_doctor.specialization || 'Medical Specialist'}
              </Text>
            </View>
          </View>
        )}

        {/* Symptoms Section */}
        {currentRecord && currentRecord.known_symptoms && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>🤒 {t('known_symptoms') || 'Known Symptoms'}</Text>
            </View>
            <View style={styles.symptomContainer}>
              <Text style={styles.symptomText}>{currentRecord.known_symptoms}</Text>
            </View>
          </View>
        )}

        {/* Allergies Section */}
        {currentRecord && currentRecord.allergies && currentRecord.allergies !== "" && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>⚠️ {t('allergies') || 'Allergies'}</Text>
            </View>
            <View style={styles.allergyContainer}>
              <Text style={styles.allergyText}>{currentRecord.allergies}</Text>
            </View>
          </View>
        )}

        {/* Medications Section */}
        {medications.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>💊 {t('current_medications') || 'Current Medications'}</Text>
              <Text style={styles.sectionCount}>{medications.length}</Text>
            </View>
            {medications.map((med) => (
              <View key={med.medication_id} style={styles.medicationCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.medicationName}>{med.medication_name}</Text>
                  {med.is_active && (
                    <View style={styles.activeBadge}>
                      <Text style={styles.activeText}>{t('active') || 'Active'}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.cardDetails}>
                  <Text style={styles.detailText}>💊 {t('dosage') || 'Dosage'}: {med.dosage}</Text>
                  <Text style={styles.detailText}>⏰ {t('frequency') || 'Frequency'}: {med.frequency}</Text>
                  <Text style={styles.detailText}>📅 {formatDate(med.start_date)} → {formatDate(med.end_date)}</Text>
                  {med.notes && <Text style={styles.noteText}>📝 {t('notes') || 'Notes'}: {med.notes}</Text>}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Treatments Section */}
        {treatments.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>🩺 {t('treatments') || 'Treatments'}</Text>
              <Text style={styles.sectionCount}>{treatments.length}</Text>
            </View>
            {treatments.map((treatment) => (
              <View key={treatment.treatment_id} style={styles.treatmentCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.treatmentName}>{treatment.treatment_name}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(treatment.status) }]}>
                    <Text style={styles.statusText}>{treatment.status}</Text>
                  </View>
                </View>
                <View style={styles.cardDetails}>
                  <Text style={styles.detailText}>🎯 {t('treatment_type') || 'Treatment Type'}: {treatment.treatment_type}</Text>
                  <Text style={styles.detailText}>📅 {formatDate(treatment.start_date)} → {formatDate(treatment.end_date)}</Text>
                  {treatment.notes && treatment.notes !== "................" && (
                    <Text style={styles.noteText}>📝 {t('notes') || 'Notes'}: {treatment.notes}</Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* No Data Message */}
        {medications.length === 0 && treatments.length === 0 && currentRecord && (
          <View style={styles.noDataContainer}>
            <Text style={styles.noDataIcon}>💊</Text>
            <Text style={styles.noDataText}>No medications or treatments prescribed yet</Text>
          </View>
        )}

      </ScrollView>

      {/* Medical Record Selector Modal */}
      <Modal
        visible={showRecordSelector}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowRecordSelector(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('select_medical_record') || 'Select Medical Record'}</Text>
              <TouchableOpacity onPress={() => setShowRecordSelector(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView>
              {medicalRecords.map((record) => (
                <TouchableOpacity
                  key={record.medical_record_id}
                  style={[
                    styles.recordOption,
                    selectedRecord?.medical_record_id === record.medical_record_id && styles.recordOptionSelected
                  ]}
                  onPress={() => handleRecordChange(record)}
                >
                  <Text style={styles.recordOptionDate}>
                    {formatDate(record.diagnosis_date)}
                  </Text>
                  <Text style={styles.recordOptionTitle}>
                    {record.cancer_type?.name || 'Medical Record'} - {getCancerStageLabel(record.cancer_stage)}
                  </Text>
                  <Text style={styles.recordOptionSubtitle}>
                    🏥 {record.hospital_name || 'Hospital'}
                  </Text>
                  <View style={styles.recordOptionStats}>
                    <Text style={styles.recordOptionStat}>
                      💊 {record.medications?.length || 0} {t('medications') || 'Meds'}
                    </Text>
                    <Text style={styles.recordOptionStat}>
                      🩺 {record.treatments?.length || 0} {t('treatments') || 'Treatments'}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    marginBottom: 4,
  },
  patientNo: {
    fontSize: 14,
    color: '#7F8C8D',
    marginBottom: 12,
  },
  recordSelector: {
    backgroundColor: '#E8F4FD',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 12,
    alignSelf: 'flex-start',
  },
  recordSelectorText: {
    color: '#3498DB',
    fontSize: 14,
    fontWeight: '500',
  },
  diagnosisContainer: {
    marginTop: 8,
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
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  infoCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  infoIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  infoLabel: {
    fontSize: 11,
    color: '#7F8C8D',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2C3E50',
    textAlign: 'center',
  },
  doctorCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  doctorIcon: {
    fontSize: 32,
    marginRight: 12,
  },
  doctorInfo: {
    flex: 1,
  },
  doctorLabel: {
    fontSize: 12,
    color: '#7F8C8D',
    marginBottom: 2,
  },
  doctorName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 2,
  },
  doctorSpecialization: {
    fontSize: 12,
    color: '#3498DB',
  },
  section: {
    marginBottom: 20,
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
  symptomContainer: {
    backgroundColor: '#FFF3E0',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#FF9800',
  },
  symptomText: {
    fontSize: 14,
    color: '#E65100',
    lineHeight: 20,
  },
  allergyContainer: {
    backgroundColor: '#FFEBEE',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#EF5350',
  },
  allergyText: {
    fontSize: 14,
    color: '#C62828',
    lineHeight: 20,
  },
  medicationCard: {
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
  treatmentCard: {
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
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  medicationName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2C3E50',
    flex: 1,
  },
  treatmentName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2C3E50',
    flex: 1,
  },
  activeBadge: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  activeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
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
  noteText: {
    fontSize: 14,
    color: '#2196F3',
    fontStyle: 'italic',
    marginTop: 4,
  },
  noDataContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    marginTop: 20,
  },
  noDataIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  noDataText: {
    fontSize: 16,
    color: '#7F8C8D',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#ECF0F1',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2C3E50',
  },
  modalClose: {
    fontSize: 24,
    color: '#7F8C8D',
    padding: 4,
  },
  recordOption: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#ECF0F1',
  },
  recordOptionSelected: {
    backgroundColor: '#E8F4FD',
  },
  recordOptionDate: {
    fontSize: 12,
    color: '#7F8C8D',
    marginBottom: 4,
  },
  recordOptionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 4,
  },
  recordOptionSubtitle: {
    fontSize: 14,
    color: '#7F8C8D',
    marginBottom: 8,
  },
  recordOptionStats: {
    flexDirection: 'row',
    gap: 16,
  },
  recordOptionStat: {
    fontSize: 12,
    color: '#3498DB',
  },
});

// import { View, Text, StyleSheet, ScrollView, SafeAreaView, ActivityIndicator, RefreshControl, TouchableOpacity } from "react-native";
// import { useEffect, useState } from "react";
// import AsyncStorage from "@react-native-async-storage/async-storage";
// import { getMedicationsByPatientId, translateToTamil } from "../Services/authService";
// import { useTranslation } from "react-i18next";

// export default function Medication() {
//   const [medicalData, setMedicalData] = useState(null);
//   const [medications, setMedications] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);
//   const [error, setError] = useState(null);
//   const { t, i18n } = useTranslation();

//   useEffect(() => {
//     fetchMedicalRecords();
//   }, [i18n.language]);

//   const fetchMedicalRecords = async () => {
//     try {
//       setLoading(true);
//       const patientId = await AsyncStorage.getItem("patientId");
      
//       console.log("Patient ID:", patientId);
      
//       if (!patientId) {
//         throw new Error("Patient ID not found");
//       }
      
//       // Call the API
//       const response = await getMedicationsByPatientId(patientId);
      
//       console.log("API Response:", response);
      
//       // Extract data from response
//       let data = response;
      
//       // Your response has { success: true, data: { ... } }
//       if (response && response.success === true && response.data) {
//         data = response.data;
//       }
      
//       console.log("Extracted data:", data);
      
//       // Extract medications only
//       let medicationsList = data.medications || [];
      
//       console.log("Medications count:", medicationsList.length);
      
//       // Translate if Tamil language is selected
//       if (i18n.language === "ta" && medicationsList.length > 0) {
//         medicationsList = await translateMedications(medicationsList);
//       }
      
//       setMedications(medicationsList);
//       setMedicalData(data);
//       setError(null);
      
//     } catch (err) {
//       console.error("Error fetching medical records:", err);
//       setError(err.message || "Failed to load medical records");
//     } finally {
//       setLoading(false);
//       setRefreshing(false);
//     }
//   };

//   const translateMedications = async (medicationsList) => {
//     try {
//       const translatedMeds = [];
//       for (let med of medicationsList) {
//         const translatedMed = { ...med };
        
//         if (med.medication_name) {
//           translatedMed.medication_name = await translateToTamil(med.medication_name);
//         }
//         if (med.dosage) {
//           translatedMed.dosage = await translateToTamil(med.dosage);
//         }
//         if (med.notes) {
//           translatedMed.notes = await translateToTamil(med.notes);
//         }
//         if (med.frequency) {
//           translatedMed.frequency = translateFrequency(med.frequency);
//         }
        
//         translatedMeds.push(translatedMed);
//       }
//       return translatedMeds;
//     } catch (err) {
//       console.log("Translation error:", err);
//       return medicationsList;
//     }
//   };

//   const translateFrequency = (frequency) => {
//     const frequencyMap = {
//       'ONCE': 'ஒரு நாளைக்கு ஒருமுறை',
//       'TWICE': 'ஒரு நாளைக்கு இரண்டு முறை',
//       'THRICE': 'ஒரு நாளைக்கு மூன்று முறை',
//       'FOUR_TIMES': 'ஒரு நாளைக்கு நான்கு முறை',
//     };
    
//     if (i18n.language === "ta" && frequencyMap[frequency]) {
//       return frequencyMap[frequency];
//     }
//     return frequency;
//   };

//   const onRefresh = () => {
//     setRefreshing(true);
//     fetchMedicalRecords();
//   };

//   const formatDate = (dateString) => {
//     if (!dateString) return 'N/A';
//     try {
//       const date = new Date(dateString);
//       return date.toLocaleDateString(i18n.language === 'ta' ? 'ta-IN' : 'en-US', {
//         year: 'numeric',
//         month: 'long',
//         day: 'numeric'
//       });
//     } catch {
//       return dateString;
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
//         <TouchableOpacity style={styles.retryButton} onPress={fetchMedicalRecords}>
//           <Text style={styles.retryText}>{t('retry') || 'Retry'}</Text>
//         </TouchableOpacity>
//       </View>
//     );
//   }

//   if (!medicalData) {
//     return (
//       <View style={styles.errorContainer}>
//         <Text style={styles.errorIcon}>📋</Text>
//         <Text style={styles.errorText}>No medical records found</Text>
//         <TouchableOpacity style={styles.retryButton} onPress={fetchMedicalRecords}>
//           <Text style={styles.retryText}>{t('retry') || 'Retry'}</Text>
//         </TouchableOpacity>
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
        
//         {/* Header */}
//         <View style={styles.header}>
//           <Text style={styles.headerTitle}>💊 {t('Medications') || 'Medications'}</Text>
//           <Text style={styles.headerSubtitle}>
//             {medications.length} {t('active_medications') || 'Active Medications'}
//           </Text>
//         </View>

//         {/* Medications Section */}
//         {medications.length > 0 ? (
//           <View style={styles.section}>
//             {medications.map((med) => (
//               <View key={med.medication_id} style={styles.medicationCard}>
//                 <View style={styles.cardHeader}>
//                   <View style={styles.medicationIconContainer}>
//                     <Text style={styles.medicationIcon}>💊</Text>
//                   </View>
//                   <View style={styles.medicationInfo}>
//                     <Text style={styles.medicationName}>{med.medication_name}</Text>
//                     {med.is_active && (
//                       <View style={styles.activeBadge}>
//                         <Text style={styles.activeText}>{t('active') || 'Active'}</Text>
//                       </View>
//                     )}
//                   </View>
//                 </View>
                
//                 <View style={styles.cardDetails}>
//                   <View style={styles.detailRow}>
//                     <Text style={styles.detailLabel}>💊 {t('dosage') || 'Dosage'}:</Text>
//                     <Text style={styles.detailValue}>{med.dosage || 'N/A'}</Text>
//                   </View>
                  
//                   <View style={styles.detailRow}>
//                     <Text style={styles.detailLabel}>⏰ {t('frequency') || 'Frequency'}:</Text>
//                     <Text style={styles.detailValue}>{med.frequency || 'N/A'}</Text>
//                   </View>
                  
//                   <View style={styles.detailRow}>
//                     <Text style={styles.detailLabel}>📅 {t('duration') || 'Duration'}:</Text>
//                     <Text style={styles.detailValue}>
//                       {formatDate(med.start_date)} → {formatDate(med.end_date)}
//                     </Text>
//                   </View>
                  
//                   {med.notes && med.notes !== "................" && (
//                     <View style={styles.noteContainer}>
//                       <Text style={styles.noteLabel}>📝 {t('notes') || 'Notes'}:</Text>
//                       <Text style={styles.noteText}>{med.notes}</Text>
//                     </View>
//                   )}
//                 </View>
//               </View>
//             ))}
//           </View>
//         ) : (
//           <View style={styles.emptyContainer}>
//             <Text style={styles.emptyIcon}>💊</Text>
//             <Text style={styles.emptyText}>{t('no_medications') || 'No medications found'}</Text>
//             <Text style={styles.emptySubtext}>{t('no_medications_message') || 'No active medications are currently prescribed'}</Text>
//           </View>
//         )}

//       </ScrollView>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   safeArea: {
//     flex: 1,
//     backgroundColor: '#F3F4F6',
//   },
//   container: {
//     flex: 1,
//     padding: 16,
//   },
//   loadingContainer: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: '#F3F4F6',
//   },
//   loadingText: {
//     marginTop: 12,
//     fontSize: 16,
//     color: '#6B7280',
//   },
//   errorContainer: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: '#F3F4F6',
//     padding: 20,
//   },
//   errorIcon: {
//     fontSize: 48,
//     marginBottom: 16,
//   },
//   errorText: {
//     fontSize: 16,
//     color: '#EF4444',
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
//     backgroundColor: '#2563eb',
//     borderRadius: 16,
//     padding: 20,
//     marginBottom: 20,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 4,
//     elevation: 3,
//   },
//   headerTitle: {
//     fontSize: 24,
//     fontWeight: 'bold',
//     color: '#FFFFFF',
//     marginBottom: 4,
//   },
//   headerSubtitle: {
//     fontSize: 14,
//     color: '#DBEAFE',
//   },
//   section: {
//     marginBottom: 20,
//   },
//   medicationCard: {
//     backgroundColor: '#FFFFFF',
//     borderRadius: 16,
//     padding: 16,
//     marginBottom: 12,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 4,
//     elevation: 2,
//   },
//   cardHeader: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginBottom: 12,
//     paddingBottom: 12,
//     borderBottomWidth: 1,
//     borderBottomColor: '#E5E7EB',
//   },
//   medicationIconContainer: {
//     width: 40,
//     height: 40,
//     borderRadius: 20,
//     backgroundColor: '#DBEAFE',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 12,
//   },
//   medicationIcon: {
//     fontSize: 20,
//   },
//   medicationInfo: {
//     flex: 1,
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//   },
//   medicationName: {
//     fontSize: 16,
//     fontWeight: 'bold',
//     color: '#1F2937',
//     flex: 1,
//   },
//   activeBadge: {
//     backgroundColor: '#10B981',
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 6,
//   },
//   activeText: {
//     color: '#FFFFFF',
//     fontSize: 10,
//     fontWeight: 'bold',
//   },
//   cardDetails: {
//     gap: 10,
//   },
//   detailRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//   },
//   detailLabel: {
//     fontSize: 13,
//     color: '#6B7280',
//     fontWeight: '500',
//   },
//   detailValue: {
//     fontSize: 13,
//     color: '#374151',
//     flex: 1,
//     textAlign: 'right',
//   },
//   noteContainer: {
//     backgroundColor: '#FEF3C7',
//     padding: 10,
//     borderRadius: 8,
//     marginTop: 4,
//   },
//   noteLabel: {
//     fontSize: 12,
//     color: '#D97706',
//     fontWeight: '600',
//     marginBottom: 4,
//   },
//   noteText: {
//     fontSize: 12,
//     color: '#92400E',
//     lineHeight: 16,
//   },
//   emptyContainer: {
//     backgroundColor: '#FFFFFF',
//     borderRadius: 16,
//     padding: 40,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   emptyIcon: {
//     fontSize: 64,
//     marginBottom: 16,
//   },
//   emptyText: {
//     fontSize: 18,
//     fontWeight: '600',
//     color: '#374151',
//     marginBottom: 8,
//   },
//   emptySubtext: {
//     fontSize: 14,
//     color: '#9CA3AF',
//     textAlign: 'center',
//   },
// });