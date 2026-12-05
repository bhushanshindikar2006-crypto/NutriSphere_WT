import {
  Stethoscope,
  Apple,
  MessageSquare,
  Send,
  Check,
  CheckCheck
} from "lucide-react";
import Card from "../../common/Card";
import EmptyState from "../../common/EmptyState";
export default function TeamMessagesTab({ messagesEndRef, handleSendMessage, formatTime, activeTab, overview, selectedClinician, setSelectedClinician, messages, messagesLoading, messageInput, setMessageInput, sendingMessage, assignedDoc, assignedDiet }) {
  return (
    <>
      {/* ========================================================================= */}
      {/* TAB 2: PRIVATE MESSAGING */}
      {/* ========================================================================= */}
      {activeTab === "messages" && (
        <Card style={{ padding: "0", background: "var(--ns-surface)", border: "1px solid var(--border-color)", borderRadius: "12px", overflow: "hidden", display: "grid", gridTemplateColumns: "280px 1fr", minHeight: "620px" }}>
          {/* Clinician Selector Sidebar */}
          <div style={{ borderRight: "1px solid var(--border-color)", background: "var(--ns-surface-alt)", display: "flex", flexDirection: "column" }}>
            <div style={{ padding: "1rem 1.15rem", borderBottom: "1px solid var(--border-color)" }}>
              <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 800, color: "var(--text-main)" }}>
                Conversations
              </h3>
              <p style={{ margin: "0.15rem 0 0 0", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                End-to-end clinical communication
              </p>
            </div>

            <div style={{ padding: "0.5rem", display: "grid", gap: "0.35rem" }}>
              {/* Doctor Conversation Tab */}
              {assignedDoc ? (
                <button
                  type="button"
                  onClick={() => setSelectedClinician(assignedDoc)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.75rem",
                    borderRadius: "8px",
                    border: "none",
                    background: selectedClinician?.userId === assignedDoc.userId ? "#ffffff" : "transparent",
                    boxShadow: selectedClinician?.userId === assignedDoc.userId ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                    cursor: "pointer",
                    textAlign: "left",
                    width: "100%",
                    transition: "all 0.15s ease"
                  }}
                >
                  <div style={{ width: "38px", height: "38px", borderRadius: "8px", background: "rgba(2, 132, 199, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--primary)" }}>
                    <Stethoscope size={18} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {assignedDoc.fullName}
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "var(--primary, #0284c7)" }}>Doctor</div>
                  </div>
                  {Boolean(overview?.unreadMessagesDoctorCount) && overview.unreadMessagesDoctorCount > 0 && (
                    <span style={{ background: "var(--primary, #0284c7)", color: "#ffffff", borderRadius: "9999px", padding: "0.1rem 0.45rem", fontSize: "0.68rem", fontWeight: 800 }}>
                      {overview.unreadMessagesDoctorCount}
                    </span>
                  )}
                </button>
              ) : (
                <div style={{ padding: "0.85rem", fontSize: "0.76rem", color: "var(--text-muted)", fontStyle: "italic" }}>
                  No assigned doctor.
                </div>
              )}

              {/* Dietitian Conversation Tab */}
              {assignedDiet ? (
                <button
                  type="button"
                  onClick={() => setSelectedClinician(assignedDiet)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.75rem",
                    borderRadius: "8px",
                    border: "none",
                    background: selectedClinician?.userId === assignedDiet.userId ? "#ffffff" : "transparent",
                    boxShadow: selectedClinician?.userId === assignedDiet.userId ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                    cursor: "pointer",
                    textAlign: "left",
                    width: "100%",
                    transition: "all 0.15s ease"
                  }}
                >
                  <div style={{ width: "38px", height: "38px", borderRadius: "8px", background: "rgba(16, 185, 129, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "#059669" }}>
                    <Apple size={18} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--text-main)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {assignedDiet.fullName}
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "#059669" }}>Dietitian</div>
                  </div>
                  {Boolean(overview?.unreadMessagesDietitianCount) && overview.unreadMessagesDietitianCount > 0 && (
                    <span style={{ background: "var(--primary, #0284c7)", color: "#ffffff", borderRadius: "9999px", padding: "0.1rem 0.45rem", fontSize: "0.68rem", fontWeight: 800 }}>
                      {overview.unreadMessagesDietitianCount}
                    </span>
                  )}
                </button>
              ) : (
                <div style={{ padding: "0.85rem", fontSize: "0.76rem", color: "var(--text-muted)", fontStyle: "italic" }}>
                  No assigned dietitian.
                </div>
              )}
            </div>

            <div style={{ marginTop: "auto", padding: "1rem", borderTop: "1px solid var(--border-color)", fontSize: "0.72rem", color: "var(--text-muted)", lineHeight: 1.4 }}>
              <strong>Privacy Assurance:</strong> Patients may communicate only with their verified healthcare partners.
            </div>
          </div>

          {/* Active Conversation Chat Window */}
          {selectedClinician ? (
            <div style={{ display: "flex", flexDirection: "column", height: "620px" }}>
              {/* Chat Header */}
              <div style={{ padding: "0.85rem 1.25rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--ns-surface)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <div style={{ width: "40px", height: "40px", borderRadius: "8px", background: "rgba(2, 132, 199, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--primary)" }}>
                    {selectedClinician.role === "DOCTOR" ? <Stethoscope size={20} /> : <Apple size={20} />}
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: "0.95rem", color: "var(--text-main)" }}>
                      {selectedClinician.fullName}
                    </div>
                    <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
                      {selectedClinician.specialization} • {selectedClinician.institution}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.72rem", color: "#059669", fontWeight: 700, background: "rgba(16, 185, 129, 0.1)", padding: "0.2rem 0.55rem", borderRadius: "9999px" }}>
                    <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#059669" }} />
                    Active Care Channel
                  </span>
                </div>
              </div>

              {/* Messages Body */}
              <div style={{ flex: 1, padding: "1.25rem", overflowY: "auto", background: "var(--ns-surface-alt)", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {messagesLoading ? (
                  <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                    Loading message history...
                  </div>
                ) : messages.length > 0 ? (
                  messages.map((m) => {
                    const isMe = m.isFromCurrentUser;
                    return (
                      <div
                        key={m.id}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: isMe ? "flex-end" : "flex-start",
                          maxWidth: "75%",
                          alignSelf: isMe ? "flex-end" : "flex-start"
                        }}
                      >
                        <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginBottom: "0.2rem", padding: "0 0.2rem" }}>
                          {isMe ? "You" : m.senderName} • {formatTime(m.sentAt)}
                        </div>
                        <div
                          style={{
                            padding: "0.75rem 1rem",
                            borderRadius: isMe ? "14px 14px 2px 14px" : "14px 14px 14px 2px",
                            background: isMe ? "var(--primary, #0284c7)" : "#ffffff",
                            color: isMe ? "#ffffff" : "var(--text-main)",
                            border: isMe ? "none" : "1px solid var(--ns-border)",
                            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                            fontSize: "0.85rem",
                            lineHeight: 1.45,
                            wordBreak: "break-word",
                            whiteSpace: "pre-wrap"
                          }}
                        >
                          {m.content}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.25rem", marginTop: "0.15rem", padding: "0 0.2rem" }}>
                          {isMe && (
                            <span style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>
                              {m.isRead ? <CheckCheck size={12} color="#0284c7" /> : <Check size={12} color="#94a3b8" />}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div style={{ padding: "3rem 1rem", textAlign: "center", color: "var(--text-muted)", margin: "auto" }}>
                    <MessageSquare size={32} color="var(--primary)" style={{ margin: "0 auto 0.75rem auto", opacity: 0.6 }} />
                    <p style={{ margin: "0 0 0.35rem 0", fontWeight: 700, color: "var(--text-main)" }}>
                      Start a private consultation with {selectedClinician.fullName}
                    </p>
                    <p style={{ margin: 0, fontSize: "0.8rem", maxWidth: "340px" }}>
                      Inquire about meal adjustments, symptom reports, or medication questions.
                    </p>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input Footer */}
              <form onSubmit={handleSendMessage} style={{ padding: "0.85rem 1.15rem", background: "var(--ns-surface)", borderTop: "1px solid var(--border-color)", display: "flex", gap: "0.6rem", alignItems: "center" }}>
                <input
                  type="text"
                  className="input-field"
                  placeholder={`Write a message to ${selectedClinician.fullName}...`}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  disabled={sendingMessage}
                  style={{ flex: 1, padding: "0.6rem 0.85rem", fontSize: "0.85rem" }}
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={sendingMessage || !messageInput.trim()}
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.6rem 1rem", fontSize: "0.85rem" }}
                >
                  <Send size={15} />
                  <span>Send</span>
                </button>
              </form>
            </div>
          ) : (
            <div style={{ padding: "4rem 2rem", textAlign: "center", margin: "auto" }}>
              <EmptyState
                icon={<MessageSquare size={36} color="var(--primary)" />}
                title="No Clinician Selected"
                description="Select an assigned physician or dietitian from the left to open your conversation."
              />
            </div>
          )}
        </Card>
      )}

    </>
  );
}
