import { useState, useEffect, useMemo, useRef } from "react";
import io from "socket.io-client";
import axios from "axios"; // Need axios to verify users
import "./ChatDrawer.css";
import { FaWifi, FaArrowLeft, FaPaperPlane, FaUserCircle } from "react-icons/fa";

export default function ChatDrawer({ onClose, username }) {
  
  const socket = useMemo(() => {
    const protocol = window.location.protocol;
    const hostname = window.location.hostname;
    return io.connect(`${protocol}//${hostname}:5001`);
  }, []);

  const [view, setView] = useState("menu");
  const [activeRoom, setActiveRoom] = useState("");
  const [roomTitle, setRoomTitle] = useState("");
  
  const [currentMessage, setCurrentMessage] = useState("");
  const [messageList, setMessageList] = useState([]);
  
  const [dmTarget, setDmTarget] = useState("");
  const [suggestedUsers, setSuggestedUsers] = useState([]); // Store suggestions
  const [errorMsg, setErrorMsg] = useState(""); // Validation Error

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => { scrollToBottom(); }, [messageList, view]);

  // Fetch Suggestions when opening menu
  useEffect(() => {
    const getSuggestions = async () => {
      try {
        const res = await axios.get("/api/users/all");
        // Filter out myself
        setSuggestedUsers(res.data.filter(u => u.username !== username));
      } catch (err) { console.log(err); }
    };
    getSuggestions();
  }, [username]);

  // Handle auto-expanding text box
  const handleInput = (e) => {
    setCurrentMessage(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${e.target.scrollHeight}px`;
  };

  useEffect(() => {
    socket.on("lan_joined", (roomName) => {
      setActiveRoom(roomName);
      setRoomTitle("Local Network Chat");
      setView("chat");
      setMessageList([]);
    });

    // LOAD HISTORY from DB
    socket.on("load_history", (history) => {
      setMessageList(history);
      scrollToBottom();
    });

    const listener = (data) => {
      setMessageList((list) => [...list, data]);
    };
    socket.on("receive_message", listener);

    return () => {
      socket.off("receive_message", listener);
      socket.off("lan_joined");
      socket.off("load_history");
    };
  }, [socket]);

  const joinLanChat = () => {
    socket.emit("join_lan");
  };

  // VALIDATE AND START DM
  const startDM = async (targetName) => {
    const nameToChat = targetName || dmTarget;
    if (!nameToChat.trim()) return;
    setErrorMsg("");

    try {
      // 1. Verify user exists
      await axios.post("/api/users/verify", { username: nameToChat });
      
      // 2. If exists, start chat
      const users = [username, nameToChat].sort(); 
      const roomName = `DM_${users[0]}_${users[1]}`;
      
      setActiveRoom(roomName);
      setRoomTitle(nameToChat);
      setMessageList([]); // Clear RAM list
      socket.emit("join_room", roomName); // Join and ask for History
      setView("chat");

    } catch (err) {
      setErrorMsg("User not found!");
    }
  };

  const sendMessage = async () => {
    if (currentMessage.trim() !== "") {
      const messageData = {
        room: activeRoom,
        author: username,
        message: currentMessage,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      await socket.emit("send_message", messageData);
      setMessageList((list) => [...list, messageData]);
      setCurrentMessage("");
      if (textareaRef.current) textareaRef.current.style.height = '40px';
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="chat-overlay">
      <div className="chat-window">
        
        <div className="chat-header">
          {view === "chat" ? (
            <button onClick={() => setView("menu")} className="back-btn"><FaArrowLeft /></button>
          ) : (
            <h3>Messages</h3>
          )}
          {view === "chat" && <h3>{roomTitle}</h3>}
          <button onClick={onClose} className="close-btn">X</button>
        </div>
        
        {view === "menu" && (
          <div className="chat-menu">
            <div className="menu-section">
              <h4>📶 Network Chat</h4>
              <button className="menu-btn local" onClick={joinLanChat}>
                <FaWifi /> Enter LAN Room
              </button>
            </div>

            <div className="menu-section">
              <h4>📩 Direct Messages</h4>
              <div className="dm-input-group">
                <input 
                  type="text" 
                  placeholder="Enter username..." 
                  value={dmTarget}
                  onChange={(e) => setDmTarget(e.target.value)}
                />
                <button onClick={() => startDM(dmTarget)}>Go</button>
              </div>
              {errorMsg && <p className="error-text">{errorMsg}</p>}
              
              {/* SUGGESTIONS */}
              <div className="suggestions-list">
                <h5>Suggested for you:</h5>
                {suggestedUsers.map(u => (
                  <div key={u._id} className="suggested-user" onClick={() => startDM(u.username)}>
                    <FaUserCircle /> {u.username}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {view === "chat" && (
          <>
            <div className="chat-body">
              {messageList.map((msg, index) => (
                <div key={index} className={`message ${username === msg.author ? "mine" : "other"}`}>
                  <div className="message-content">{msg.message}</div>
                  <div className="message-meta">{msg.time}</div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <div className="chat-footer">
              <textarea
                ref={textareaRef}
                value={currentMessage}
                placeholder="Type a message..."
                onChange={handleInput}
                onKeyPress={handleKeyPress}
                rows={1}
              />
              <button onClick={sendMessage}><FaPaperPlane /></button>
            </div>
          </>
        )}

      </div>
    </div>
  );
}