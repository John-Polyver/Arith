const router = require('express').Router();
const Competition = require('../models/Competition');
const User = require('../models/User'); // Ensure User is imported

// ==========================================
// SPECIFIC ROUTES (MUST BE AT THE TOP)
// ==========================================

// 1. GET POSTS NEARBY
router.get('/nearby', async (req, res) => {
  try {
    const { lat, lng, range } = req.query;
    if (!lat || !lng) return res.status(400).json("Missing coordinates");

    const posts = await Competition.find({
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: parseInt(range) || 50000 
        }
      }
    });
    res.status(200).json(posts);
  } catch (err) { res.status(500).json(err); }
});

// 2. GET TRENDING POSTS (Top 3 by Likes)
router.get('/trending', async (req, res) => {
  try {
    const posts = await Competition.find();
    // Sort descending by likes length
    posts.sort((a, b) => b.likes.length - a.likes.length);
    // Take top 3
    res.status(200).json(posts.slice(0, 3));
  } catch (err) { res.status(500).json(err); }
});

// 3. GET ALL SAVED POSTS (AGGREGATE)
router.get('/saved-all/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json("User not found");

    let allPostIds = [];
    if (user.sketchbooks) {
      user.sketchbooks.forEach(book => {
        allPostIds = [...allPostIds, ...book.posts];
      });
    }
    const uniqueIds = [...new Set(allPostIds)];
    const posts = await Competition.find({ _id: { $in: uniqueIds } });
    res.status(200).json(posts);
  } catch (err) { res.status(500).json(err); }
});

// 4. GET SAVED POSTS (SPECIFIC BOOK)
router.get('/saved/:userId/:bookName', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    const book = user.sketchbooks.find(b => b.name === req.params.bookName);
    if (!book) return res.status(200).json([]); 
    const posts = await Competition.find({ _id: { $in: book.posts } });
    res.status(200).json(posts);
  } catch (err) { res.status(500).json(err); }
});

// 5. CREATE SKETCHBOOK
router.post('/sketchbooks/create', async (req, res) => {
  try {
    const { userId, name, color } = req.body;
    const user = await User.findById(userId);
    if (user.sketchbooks.some(b => b.name === name)) {
      return res.status(400).json("Exists");
    }
    await user.updateOne({ 
      $push: { sketchbooks: { name, posts: [], color: color || "#000000" } } 
    });
    const updatedUser = await User.findById(userId); 
    res.status(200).json(updatedUser.sketchbooks);
  } catch (err) { res.status(500).json(err); }
});

// 6. DELETE SKETCHBOOK
router.delete('/sketchbooks/delete', async (req, res) => {
  try {
    const { userId, bookName } = req.body;
    if (bookName === "All Saves") return res.status(400).json("Cannot delete default");
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $pull: { sketchbooks: { name: bookName } } },
      { new: true }
    );
    res.status(200).json(updatedUser);
  } catch (err) { res.status(500).json(err); }
});

// ==========================================
// ID-BASED ROUTES (MUST BE AFTER SPECIFIC ONES)
// ==========================================

// 7. SAVE POST TO BOOK
router.put('/:id/save-to-book', async (req, res) => {
  try {
    const { userId, bookName } = req.body;
    const postId = req.params.id;
    const user = await User.findById(userId);
    const bookIndex = user.sketchbooks.findIndex(b => b.name === bookName);
    
    if (bookIndex === -1) return res.status(404).json("Book not found");
    const book = user.sketchbooks[bookIndex];

    if (book.posts.includes(postId)) {
      book.posts = book.posts.filter(p => p !== postId); // Remove
    } else {
      book.posts.push(postId); // Add
    }
    await user.save();
    res.status(200).json({ status: "success", sketchbooks: user.sketchbooks });
  } catch (err) { res.status(500).json(err); }
});

// 8. LIKE POST
router.put('/:id/like', async (req, res) => {
  try {
    const post = await Competition.findById(req.params.id);
    const { userId } = req.body;
    if (!post.likes.includes(userId)) {
      await post.updateOne({ $push: { likes: userId } });
    } else {
      await post.updateOne({ $pull: { likes: userId } });
    }
    // Return updated post object
    const updatedPost = await Competition.findById(req.params.id);
    res.status(200).json(updatedPost);
  } catch (err) { res.status(500).json(err); }
});

// 9. COMMENT ON POST
router.post('/:id/comment', async (req, res) => {
  try {
    const post = await Competition.findById(req.params.id);
    const { username, text } = req.body;
    await post.updateOne({ $push: { comments: { username, text } } });
    const updatedPost = await Competition.findById(req.params.id);
    res.status(200).json(updatedPost);
  } catch (err) { res.status(500).json(err); }
});

// 10. DELETE COMMENT
router.delete('/:postId/comment', async (req, res) => {
  try {
    const { commentText, commentAuthorUsername } = req.body;
    await Competition.findByIdAndUpdate(req.params.postId, {
      $pull: { comments: { text: commentText, username: commentAuthorUsername } }
    });
    res.status(200).json("Comment deleted");
  } catch (err) { res.status(500).json(err); }
});

// 11. DELETE POST
router.delete('/:id', async (req, res) => {
  try {
    const post = await Competition.findById(req.params.id);
    if (post.createdBy.toString() === req.body.userId) {
      await post.deleteOne();
      res.status(200).json("Deleted");
    } else {
      res.status(403).json("Unauthorized");
    }
  } catch (err) { res.status(500).json(err); }
});

// 12. CREATE POST (Basic)
router.post('/', async (req, res) => {
  try {
    const newPost = new Competition(req.body);
    const savedPost = await newPost.save();
    res.status(200).json(savedPost);
  } catch (err) { res.status(500).json(err); }
});

// 13. GET ALL POSTS (Main Feed - Search & Filter)
// Keep this at the very bottom as a "Catch-all" for getting posts
router.get('/', async (req, res) => {
  try {
    const { userId, categories, search } = req.query;
    let dbQuery = {};

    if (search) {
      dbQuery.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    let posts = await Competition.find(dbQuery);

    if (userId || categories) {
      const interestList = categories ? categories.split(',') : [];
      posts.sort((a, b) => {
        const aIsMine = a.createdBy && a.createdBy.toString() === userId;
        const bIsMine = b.createdBy && b.createdBy.toString() === userId;
        if (aIsMine && !bIsMine) return -1;
        if (!aIsMine && bIsMine) return 1;

        const aIsInterest = interestList.includes(a.category);
        const bIsInterest = interestList.includes(b.category);
        if (aIsInterest && !bIsInterest) return -1;
        if (!aIsInterest && bIsInterest) return 1;

        return new Date(b.createdAt) - new Date(a.createdAt);
      });
    } else {
      posts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    res.status(200).json(posts);
  } catch (err) { res.status(500).json(err); }
});

module.exports = router;