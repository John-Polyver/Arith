import { useState } from 'react';
import './CalendarView.css';

export default function CalendarView({ savedPosts, user }) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0 = Jan, 11 = Dec

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay(); // 0 = Sunday

  const changeMonth = (offset) => {
    setCurrentDate(new Date(year, month + offset, 1));
  };

  // Helper: Find which color this post should have based on the user's sketchbooks
  const getPostColor = (postId) => {
    const book = user?.sketchbooks?.find(b => b.posts.includes(postId));
    return book ? book.color : '#FFD700'; // Default Yellow if not found
  };

  // Helper: Match events to the grid day (Ignoring Timezones)
  const getEventsForDay = (day) => {
    // 1. Construct the ID of the current grid cell: "2025-12-04"
    const cellKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    return savedPosts.filter(post => {
      if (!post.eventDate) return false;
      
      // 2. Extract the "YYYY-MM-DD" part from the post's date string
      const postDateKey = post.eventDate.split('T')[0];

      // 3. Compare exact strings
      return postDateKey === cellKey;
    });
  };

  const renderDays = () => {
    const days = [];
    
    // Empty slots for days before the 1st of the month
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
    }

    // Actual days
    for (let d = 1; d <= daysInMonth; d++) {
      const events = getEventsForDay(d);
      
      // Highlight "Today"
      const today = new Date();
      const isToday = 
        today.getDate() === d && 
        today.getMonth() === month && 
        today.getFullYear() === year;

      days.push(
        <div key={d} className={`calendar-day ${isToday ? 'today' : ''}`}>
          <span className="day-number">{d}</span>
          <div className="day-events">
            {events.map(ev => {
              const dotColor = getPostColor(ev._id);
              return (
                <div 
                  key={ev._id} 
                  className="event-dot" 
                  title={ev.title}
                  style={{
                    backgroundColor: dotColor,
                    // If color is black/dark purple, make text white. Otherwise black.
                    color: dotColor === '#000000' || dotColor === '#9D4EDD' ? 'white' : 'black',
                    border: 'none'
                  }}
                >
                  {ev.title}
                </div>
              )
            })}
          </div>
        </div>
      );
    }
    return days;
  };

  return (
    <div className="calendar-container">
      <div className="calendar-header">
        <button onClick={() => changeMonth(-1)}>←</button>
        <h2>{currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</h2>
        <button onClick={() => changeMonth(1)}>→</button>
      </div>
      
      <div className="weekdays-row">
        <div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div>
      </div>

      <div className="calendar-grid">
        {renderDays()}
      </div>
    </div>
  );
}