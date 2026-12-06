import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";


import careTeamService from "../services/careTeamService";




export default function useHealthcareTeam() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "overview";
// Navigation tab state: "overview", "messages", "appointments", "consultations", "instructions"
  const [activeTab, setActiveTab] = useState(initialTab);

  // Care team overview data
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  // Private Messaging state
  const [selectedClinician, setSelectedClinician] = useState(null); // active clinician to chat with
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messageInput, setMessageInput] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const messagesEndRef = useRef(null);

  // Appointments state
  const [appointments, setAppointments] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [appointmentFilter, setAppointmentFilter] = useState("ALL"); // "ALL", "UPCOMING", "COMPLETED", "CANCELLED"
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookForm, setBookForm] = useState({
    clinicianUserId: "",
    appointmentDate: "",
    appointmentType: "TELECONSULTATION",
    reason: "",
    location: ""
  });
  const [submittingBook, setSubmittingBook] = useState(false);
  const [cancelModalAppt, setCancelModalAppt] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancellingAppt, setCancellingAppt] = useState(false);
  const [rescheduleModalAppt, setRescheduleModalAppt] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [reschedulingAppt, setReschedulingAppt] = useState(false);

  // Consultations state
  const [consultations, setConsultations] = useState([]);
  const [consultationsLoading, setConsultationsLoading] = useState(false);
  const [selectedConsultation, setSelectedConsultation] = useState(null);

  // Clinical Instructions state
  const [instructions, setInstructions] = useState([]);
  const [instructionsLoading, setInstructionsLoading] = useState(false);
  const [instructionAuthorFilter, setInstructionAuthorFilter] = useState("ALL"); // "ALL", "DOCTOR", "DIETITIAN"

  // 1. Fetch Care Team Overview
  const loadOverview = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const data = await careTeamService.getOverview();
      setOverview(data);

      // Default selected clinician for messaging
      if (!selectedClinician) {
        if (data?.assignedDoctor) {
          setSelectedClinician(data.assignedDoctor);
        } else if (data?.assignedDietitian) {
          setSelectedClinician(data.assignedDietitian);
        }
      }
    } catch (err) {
      console.error("Failed to load care team overview", err);
      setError("Unable to retrieve healthcare team details. Please check your connection.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedClinician]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  // Sync tab with URL param
  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  };

  // 2. Fetch Messages when a clinician is selected in messaging tab
  const loadMessages = useCallback(async (targetUserId, markRead = true) => {
    if (!targetUserId) return;
    try {
      const list = await careTeamService.getMessages(targetUserId);
      setMessages(Array.isArray(list) ? list : []);

      if (markRead) {
        careTeamService.markMessagesRead(targetUserId).catch(() => {});
      }
    } catch (err) {
      console.error("Failed to load messages", err);
    }
  }, []);

  // Polling for new messages every 4 seconds when in "messages" tab
  useEffect(() => {
    if (activeTab === "messages" && selectedClinician?.userId) {
      setMessagesLoading(true);
      loadMessages(selectedClinician.userId, true).finally(() => setMessagesLoading(false));

      const interval = setInterval(() => {
        loadMessages(selectedClinician.userId, false);
      }, 4000);

      return () => clearInterval(interval);
    }
  }, [activeTab, selectedClinician, loadMessages]);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Handle Send Message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageInput.trim() || !selectedClinician?.userId || sendingMessage) return;

    const content = messageInput.trim();
    setMessageInput("");
    setSendingMessage(true);

    try {
      const sent = await careTeamService.sendMessage({
        recipientUserId: selectedClinician.userId,
        content: content
      });

      setMessages((prev) => [...prev, sent]);
      loadOverview(true); // update unread counters
    } catch (err) {
      console.error("Failed to send message", err);
      setError(err.response?.data?.message || "Failed to deliver message. Please try again.");
    } finally {
      setSendingMessage(false);
    }
  };

  // 3. Fetch Appointments
  const loadAppointments = useCallback(async () => {
    setAppointmentsLoading(true);
    try {
      const list = await careTeamService.getAppointments(appointmentFilter);
      setAppointments(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Failed to load appointments", err);
    } finally {
      setAppointmentsLoading(false);
    }
  }, [appointmentFilter]);

  useEffect(() => {
    if (activeTab === "appointments") {
      loadAppointments();
    }
  }, [activeTab, loadAppointments]);

  // Handle Book Appointment Submit
  const handleBookAppointment = async (e) => {
    e.preventDefault();
    if (!bookForm.clinicianUserId || !bookForm.appointmentDate) {
      setError("Please select a healthcare professional and appointment time.");
      return;
    }

    setSubmittingBook(true);
    try {
      await careTeamService.bookAppointment({
        clinicianUserId: Number(bookForm.clinicianUserId),
        appointmentDate: bookForm.appointmentDate,
        appointmentType: bookForm.appointmentType,
        reason: bookForm.reason || "Routine Health & Nutrition Check-in",
        location: bookForm.location || ""
      });

      setShowBookModal(false);
      setBookForm({
        clinicianUserId: "",
        appointmentDate: "",
        appointmentType: "TELECONSULTATION",
        reason: "",
        location: ""
      });
      loadAppointments();
      loadOverview(true);
    } catch (err) {
      console.error("Failed to book appointment", err);
      setError(err.response?.data?.message || "Failed to schedule appointment.");
    } finally {
      setSubmittingBook(false);
    }
  };

  // Handle Cancel Appointment
  const handleCancelAppointment = async () => {
    if (!cancelModalAppt || !cancelReason.trim()) {
      setError("Please specify a reason for cancellation.");
      return;
    }

    setCancellingAppt(true);
    setError("");
    try {
      await careTeamService.cancelAppointment(cancelModalAppt.id, cancelReason.trim());
      setCancelModalAppt(null);
      setCancelReason("");
      loadAppointments();
      loadOverview(true);
    } catch (err) {
      console.error("Failed to cancel appointment", err);
      setError(err.response?.data?.message || "Failed to cancel appointment.");
    } finally {
      setCancellingAppt(false);
    }
  };

  // Handle Reschedule Appointment
  const handleRescheduleAppointment = async () => {
    if (!rescheduleModalAppt || !rescheduleDate) {
      setError("Please select a new date and time.");
      return;
    }

    setReschedulingAppt(true);
    setError("");
    try {
      await careTeamService.rescheduleAppointment(rescheduleModalAppt.id, rescheduleDate, "Patient requested reschedule");
      setRescheduleModalAppt(null);
      setRescheduleDate("");
      loadAppointments();
      loadOverview(true);
    } catch (err) {
      console.error("Failed to reschedule appointment", err);
      setError(err.response?.data?.message || "Failed to reschedule appointment.");
    } finally {
      setReschedulingAppt(false);
    }
  };

  // 4. Fetch Consultations
  const loadConsultations = useCallback(async () => {
    setConsultationsLoading(true);
    try {
      const list = await careTeamService.getConsultations();
      setConsultations(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Failed to load consultations", err);
    } finally {
      setConsultationsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "consultations") {
      loadConsultations();
    }
  }, [activeTab, loadConsultations]);

  // 5. Fetch Clinical Instructions
  const loadInstructions = useCallback(async () => {
    setInstructionsLoading(true);
    try {
      const list = await careTeamService.getInstructions();
      setInstructions(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Failed to load instructions", err);
    } finally {
      setInstructionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "instructions") {
      loadInstructions();
    }
  }, [activeTab, loadInstructions]);

  // Filtered Instructions
  const filteredInstructions = instructions.filter((inst) => {
    if (instructionAuthorFilter === "DOCTOR") return inst.authorRole === "DOCTOR";
    if (instructionAuthorFilter === "DIETITIAN") return inst.authorRole === "DIETITIAN";
    return true;
  });

  // Quick switch to chat with a specific clinician
  const openChatWith = (clinician) => {
    setSelectedClinician(clinician);
    handleTabChange("messages");
  };

  // Format Helper for Timestamps
  const formatTime = (isoStr) => {
    if (!isoStr) return "";
    try {
      const d = new Date(isoStr);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch (_e) {
      return "";
    }
  };

  const formatDate = (isoStr) => {
    if (!isoStr) return "";
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
    } catch (_e) {
      return "";
    }
  };


  const assignedDoc = overview?.assignedDoctor;
  const assignedDiet = overview?.assignedDietitian;

  return {
    activeTab, setActiveTab, overview, setOverview, loading, setLoading, error, setError, refreshing, setRefreshing, selectedClinician, setSelectedClinician, messages, setMessages, messagesLoading, setMessagesLoading, messageInput, setMessageInput, sendingMessage, setSendingMessage, messagesEndRef, appointments, setAppointments, appointmentsLoading, setAppointmentsLoading, appointmentFilter, setAppointmentFilter, showBookModal, setShowBookModal, bookForm, setBookForm, submittingBook, setSubmittingBook, cancelModalAppt, setCancelModalAppt, cancelReason, setCancelReason, cancellingAppt, setCancellingAppt, rescheduleModalAppt, setRescheduleModalAppt, rescheduleDate, setRescheduleDate, reschedulingAppt, setReschedulingAppt, consultations, setConsultations, consultationsLoading, setConsultationsLoading, selectedConsultation, setSelectedConsultation, instructions, setInstructions, instructionsLoading, setInstructionsLoading, instructionAuthorFilter, setInstructionAuthorFilter, loadOverview, handleTabChange, loadMessages, handleSendMessage, loadAppointments, handleBookAppointment, handleCancelAppointment, handleRescheduleAppointment, loadConsultations, loadInstructions, filteredInstructions, openChatWith, formatTime, formatDate, assignedDoc, assignedDiet
  };
}
