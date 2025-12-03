import { useEffect, useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ThemeContext } from './context/ThemeContext'; 
import './Home.css';

// --- COMPONENTS ---
import CreatePost from './Createpost';
import EditProfile from './EditProfile';
import SaveModal from './SaveModal';
import ChatDrawer from './ChatDrawer';
import CalendarView from './CalendarView'; // Imported Calendar

// --- ICONS ---
import { 
  FaHome, FaFire, FaMapMarkerAlt, FaCalendarAlt, FaBookmark, 
  FaEnvelope, FaBell, FaSearch, FaUserEdit, FaMoon, FaSun, FaTrash,
  FaRegBookmark, FaTimesCircle 
} from 'react-icons/fa';

// --- ASSETS ---
import heartIcon from './assets/Heart.png';
import redHeartIcon from './assets/redhrt.png';
import commentIcon from './assets/comment.png';
import shareIcon from './assets/share.png';

export default function Home() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useContext(ThemeContext);
  const [searchTerm, setSearchTerm] = useState("");
  const [trendingPosts, setTrendingPosts] = useState([]);
  
  // --- STATE ---
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  
  // Navigation & Filters
  const [activeTab, setActiveTab] = useState('Feed');
  const [activeFilter, setActiveFilter] = useState('All Events');
  const [activeSketchbook, setActiveSketchbook] = useState("All Saves");
  const [searchRange, setSearchRange] = useState(50000);
  const [location, setLocation] = useState(null);

  // Modals & Drawers
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [saveModalPostId, setSaveModalPostId] = useState(null);

  // Interaction State
  const [activeCommentBox, setActiveCommentBox] = useState(null);
  const [commentText, setCommentText] = useState("");

  const fetchTrending = async () => {
    try {
      const res = await axios.get("/api/posts/trending");
      setTrendingPosts(res.data);
    } catch (err) { console.log(err); }
  };

  // --- INITIAL LOAD ---
  useEffect(() => {
    const userInfo = localStorage.getItem("user");
    if (userInfo) {
      const parsedUser = JSON.parse(userInfo);
      setUser(parsedUser);
      if (!parsedUser.sketchbooks) parsedUser.sketchbooks = [];
      fetchPosts(parsedUser); 
      fetchTrending(); // <--- ADD THIS
    } else {
      navigate('/login');
    }
  }, [navigate]);
  // --- FETCHING FUNCTIONS ---
 // 1. Main Feed (AI Personalized + Search)
  const fetchPosts = async (currentUser = user, term = searchTerm) => {
    try {
      let url = "/api/posts";
      const params = new URLSearchParams();

      // Add Search Term
      if (term) params.append("search", term);

      // Add Sorting Params
      if (currentUser && activeTab === 'Feed') {
        params.append("userId", currentUser._id);
        const interests = currentUser.interests?.mainFields?.join(",") || "";
        params.append("categories", interests);
      }

      const res = await axios.get(`${url}?${params.toString()}`);
      setPosts(res.data);
    } catch (err) { console.log(err); }
  };

  const fetchNearbyPosts = async (lat, lng, dist) => {
    try {
      const res = await axios.get(`/api/posts/nearby?lat=${lat}&lng=${lng}&range=${dist}`);
      setPosts(res.data);
    } catch (err) { console.log(err); }
  };

  const fetchSavedPosts = async (bookName = "All Saves") => {
    try {
      const currentUser = JSON.parse(localStorage.getItem("user"));
      if (!currentUser) return;

      let res;
      
      // IF CALENDAR: Fetch EVERYTHING from ALL books so we see the full schedule
      if (activeTab === 'Calendar') {
         res = await axios.get(`/api/posts/saved-all/${currentUser._id}`);
      } 
      // IF SAVED TAB: Fetch only the specific book
      else {
         const targetBook = bookName || currentUser.sketchbooks?.[0]?.name || "All Saves";
         res = await axios.get(`/api/posts/saved/${currentUser._id}/${targetBook}`);
         setActiveSketchbook(targetBook);
      }

      setPosts(res.data.reverse());
    } catch (err) { console.log(err); }
  };

  // --- HANDLERS ---
  const handleTabChange = (tabName) => {
    setActiveTab(tabName);
    
    // 1. Normal Feed
    if (tabName === 'Feed') fetchPosts();
    
    // 2. Saved / Calendar
    if (tabName === 'Saved' || tabName === 'Calendar') {
      const firstBook = user?.sketchbooks?.[0]?.name || "All Saves";
      fetchSavedPosts(firstBook); 
    }

    // 3. --- NEW: TRENDING LOGIC ---
    if (tabName === 'Trending') {
      // Use the route we just made!
      axios.get("/api/posts/trending")
        .then(res => setPosts(res.data))
        .catch(err => console.log(err));
    }
    
    // 4. Nearby
    if (tabName === 'Nearby') handleNearbyClick();
  };

  const handleNearbyClick = () => {
    setActiveTab('Nearby');
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
          fetchNearbyPosts(position.coords.latitude, position.coords.longitude, searchRange);
        },
        (error) => alert("Allow location access to find events near you!")
      );
    }
  };

  // --- ACTIONS ---
  const handleLike = async (postId) => {
    try {
      const res = await axios.put(`/api/posts/${postId}/like`, { userId: user._id });
      // Update post in the list safely
      if (res.data && res.data._id) {
        setPosts(posts.map(p => p._id === postId ? res.data : p));
      }
    } catch (err) { console.log(err); }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm("Delete this sketch?")) return;
    try {
      await axios.delete(`/api/posts/${postId}`, { data: { userId: user._id } });
      setPosts(posts.filter(p => p._id !== postId)); 
    } catch (err) { alert("You can only delete your own posts!"); }
  };

  const handleDeleteSketchbook = async (bookName) => {
    if(bookName === "All Saves") { alert("Cannot delete the default book."); return; }
    if(!window.confirm(`Delete sketchbook "${bookName}"?`)) return;

    try {
       const res = await axios.delete('/api/posts/sketchbooks/delete', { 
         data: { userId: user._id, bookName } 
       });
       localStorage.setItem("user", JSON.stringify(res.data));
       setUser(res.data);
       fetchSavedPosts("All Saves");
    } catch(err) { alert("Failed to delete sketchbook"); }
  };

  const submitComment = async (postId) => {
    if (!commentText.trim()) return;
    try {
      await axios.post(`/api/posts/${postId}/comment`, { username: user.username, text: commentText });
      setCommentText("");
      setActiveCommentBox(null);
      // Refresh current view logic... 
      // Ideally re-fetch specific post, but full refresh works for now:
      if(activeTab === 'Saved') fetchSavedPosts(activeSketchbook); 
      else if(activeTab === 'Calendar') { /* do nothing visually */ } 
      else fetchPosts();
    } catch (err) { console.log(err); }
  };

  const handleDeleteComment = async (postId, comment) => {
    if(!window.confirm("Delete this comment?")) return;
    try {
       await axios.delete(`/api/posts/${postId}/comment`, {
         data: { commentText: comment.text, commentAuthorUsername: comment.username }
       });
       if (activeTab === 'Saved') fetchSavedPosts(activeSketchbook); else fetchPosts();
    } catch(err) { console.log(err); }
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate('/login');
  };

  const filters = ["All Events", "MUN", "Hackathon", "Workshop", "Conference"];
  const isPostSaved = (postId) => user?.sketchbooks?.some(book => book.posts.includes(postId));
  const hasLiked = (post) => post.likes?.includes(user?._id);

  return (
    <div className="layout">
      {/* --- SIDEBAR --- */}
      <nav className="sidebar">
        <h1 className="logo-text">Arith.</h1>
        <button className={`nav-item ${activeTab === 'Feed' ? 'active' : ''}`} onClick={() => handleTabChange('Feed')}>
          <FaHome className="icon" /> <span>Feed</span>
        </button>
        <button 
  className={`nav-item ${activeTab === 'Trending' ? 'active' : ''}`} 
  onClick={() => handleTabChange('Trending')}
>
  <FaFire className="icon" /> <span>Trending</span>
</button>
        <button className={`nav-item ${activeTab === 'Nearby' ? 'active' : ''}`} onClick={() => handleTabChange('Nearby')}>
          <FaMapMarkerAlt className="icon" /> <span>Nearby</span>
        </button>
        <button className={`nav-item ${activeTab === 'Calendar' ? 'active' : ''}`} onClick={() => handleTabChange('Calendar')}>
          <FaCalendarAlt className="icon" /> <span>Calendar</span>
        </button>
        <button className={`nav-item ${activeTab === 'Saved' ? 'active' : ''}`} onClick={() => handleTabChange('Saved')}>
          <FaBookmark className="icon" /> <span>Saved</span>
        </button>
        <button className="nav-item" onClick={() => setIsChatOpen(true)}>
          <FaEnvelope className="icon" /> <span>Messages</span><span className="badge">LIVE</span>
        </button>
        <div className="spacer" style={{flex: 1}}></div>
        <button className="nav-item" onClick={toggleTheme} style={{marginBottom: '10px'}}>
          {theme === 'light' ? <FaMoon className="icon"/> : <FaSun className="icon"/>}<span>{theme === 'light' ? 'Dark' : 'Light'}</span>
        </button>
        <button onClick={handleLogout} className="logout-btn">Log Out</button>
      </nav>

      {/* --- FEED AREA --- */}
      <main className="feed">
        <div className="feed-top-bar">
          <h2 className="page-title">
            {activeTab === 'Nearby' ? 'Local Events' : 
             activeTab === 'Saved' ? 'My Sketchbooks' : 
             activeTab === 'Calendar' ? 'My Schedule' : 'Community Feed'}
          </h2>
          <div className="top-actions">
            <button className="icon-btn"><FaBell /></button>
            <button className="create-btn" onClick={() => setIsModalOpen(true)}>+ New Post</button>
          </div>
        </div>

        <div className="search-container">
          <input 
            type="text" 
            placeholder="Search events, MUNs, hackathons..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && fetchPosts(user, searchTerm)}
          />
          <FaSearch 
            className="search-icon" 
            style={{cursor: 'pointer'}} 
            onClick={() => fetchPosts(user, searchTerm)}
          />
        </div>

        {/* --- DYNAMIC FILTER BAR --- */}
        {activeTab === 'Nearby' ? (
          <div className="range-selector-container">
            <label>🔎 Radius: </label>
            <select className="sketch-select" value={searchRange} onChange={(e) => setSearchRange(e.target.value)}>
              <option value="50000">District (50km)</option>
              <option value="500000">State (500km)</option>
            </select>
          </div>
        ) : activeTab === 'Saved' ? (
          <div className="filter-scroll">
            {user?.sketchbooks?.map(book => (
              <div key={book.name} style={{position: 'relative', display: 'inline-block'}}>
                 <button 
                  className={`filter-pill ${activeSketchbook === book.name ? 'active' : ''}`}
                  onClick={() => fetchSavedPosts(book.name)}
                  style={{paddingRight: book.name !== "All Saves" ? '30px' : '15px'}}
                >
                  📖 {book.name}
                </button>
                {book.name !== "All Saves" && (
                  <FaTimesCircle className="delete-book-icon" onClick={(e) => { e.stopPropagation(); handleDeleteSketchbook(book.name); }} />
                )}
               </div>
            ))}
          </div>
        ) : activeTab === 'Calendar' ? (
           null
        ) : (
          <div className="filter-scroll">
            {filters.map(filter => (
              <button key={filter} className={`filter-pill ${activeFilter === filter ? 'active' : ''}`} onClick={() => setActiveFilter(filter)}>{filter}</button>
            ))}
          </div>
        )}

        {/* --- CONTENT SWITCHER --- */}
        {activeTab === 'Calendar' ? (
          // THIS IS THE LINE I CHANGED:
          <CalendarView savedPosts={posts} user={user} />
        ) : (
          /* NORMAL POST LIST */
          <div className="posts-list">
            {posts.length === 0 ? (
              <div style={{textAlign:'center', marginTop:'50px', opacity:0.6}}>Nothing found here.</div>
            ) : (
              posts.map((post) => (
                <div key={post._id} className="post-card">
                  <div className="post-header">
                    <div className="user-info">
                      <div className="avatar-circle">{post.username ? post.username[0] : "U"}</div>
                      <div>
                        <span className="username">@{post.username}</span>
                        <span className="timestamp">{new Date(post.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div style={{display:'flex', gap:'10px'}}>
                      <span className={`cat-badge ${post.category}`}>{post.category}</span>
                      <button 
                        onClick={() => setSaveModalPostId(post._id)} 
                        style={{background:'none', border:'none', cursor:'pointer', fontSize:'1.2rem', color: 'var(--text-color)'}}
                      >
                        {isPostSaved(post._id) ? <FaBookmark /> : <FaRegBookmark />}
                      </button>
                      {user && post.createdBy === user._id && (
                        <button className="delete-btn" onClick={() => handleDeletePost(post._id)}><FaTrash /></button>
                      )}
                    </div>
                  </div>
                  
                  <h3>{post.title}</h3>
                  <p>{post.description}</p>
                  {post.eventDate && <p style={{fontSize:'0.9rem', fontWeight:'bold', opacity: 0.7}}>📅 {new Date(post.eventDate).toDateString()}</p>}
                  
                  {post.comments && post.comments.length > 0 && (
                      <div className="comments-preview">
                        {post.comments.map((c, i) => (
                          <div key={i} className="comment-row">
                            <p className="comment-text"><strong>{c.username}:</strong> {c.text}</p>
                            {user?.username === c.username && <FaTrash className="delete-comment-icon" onClick={() => handleDeleteComment(post._id, c)}/>}
                          </div>
                        ))}
                      </div>
                  )}
                  {activeCommentBox === post._id && (
                      <div className="comment-input-area">
                        <input type="text" placeholder="Write a comment..." value={commentText} onChange={(e) => setCommentText(e.target.value)} />
                        <button onClick={() => submitComment(post._id)}>Send</button>
                      </div>
                  )}

                  <div className="post-footer">
                    <button className="action-btn" onClick={() => handleLike(post._id)}>
                      <img src={hasLiked(post) ? redHeartIcon : heartIcon} className="action-icon" style={hasLiked(post) ? {transform: 'scale(1.1)'} : {}} />
                      <span>{post.likes?.length || 0}</span>
                    </button>
                    <button className="action-btn" onClick={() => setActiveCommentBox(activeCommentBox === post._id ? null : post._id)}>
                      <img src={commentIcon} className="action-icon" /><span>{post.comments?.length || 0}</span>
                    </button>
                    <button className="action-btn"><img src={shareIcon} className="action-icon" /></button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>

      {/* --- RIGHT SIDEBAR --- */}
      <aside className="right-panel">
        <div className="widget profile-widget">
          <div className="big-avatar" style={{backgroundColor: user?.profileColor || '#000'}}>{user?.username?.[0]}</div>
          <h3>{user?.username}</h3>
          <p className="email-text">{user?.bio || "No bio yet."}</p>
          <div className="stats-row">
            <div><strong>{posts.filter(p => p.createdBy === user?._id).length}</strong><br/>Posts</div>
            <div><strong>{user?.sketchbooks?.reduce((acc, book) => acc + book.posts.length, 0) || 0}</strong><br/>Saved</div>
          </div>
          <button className="edit-btn" onClick={() => setIsEditOpen(true)}><FaUserEdit style={{marginRight: '8px'}}/> Edit Profile</button>
        </div>
        <div className="widget trending-widget">
          <h3>🔥 Trending Events</h3>
          {trendingPosts.length === 0 ? (
            <p style={{opacity: 0.6, fontSize:'0.9rem'}}>No trends yet.</p>
          ) : (
            trendingPosts.map(post => (
              <div key={post._id} className="trend-item" onClick={() => alert("Go to post: " + post.title)}>
                <h4>{post.title}</h4>
                <p>{post.likes.length} interested ⭐</p>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* --- MODALS --- */}
      {isModalOpen && <CreatePost onClose={() => setIsModalOpen(false)} onPostCreated={() => fetchPosts(user)} />}
      {isEditOpen && <EditProfile user={user} onClose={() => setIsEditOpen(false)} onUpdate={(u) => setUser(u)} />}
      {isChatOpen && <ChatDrawer onClose={() => setIsChatOpen(false)} username={user?.username} />}
      {saveModalPostId && <SaveModal user={user} postId={saveModalPostId} onClose={() => setSaveModalPostId(null)} onUpdateUser={(u) => setUser(u)} />}
    </div>
  );
}