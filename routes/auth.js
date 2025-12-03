const router = require('express').Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');

// 1. SIGN UP ROUTE
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, interests, location } = req.body;

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      username,
      email,
      password: hashedPassword,
      interests,
      location: location || { type: "Point", coordinates: [0, 0] }
    });

    const user = await newUser.save();
    res.status(200).json(user);

  } catch (err) {
    console.log("SIGNUP ERROR:", err);
    res.status(500).json(err);
  }
});

// 2. LOGIN ROUTE
router.post('/login', async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    
    if (!user) {
      return res.status(404).json("User not found!");
    }

    const validPassword = await bcrypt.compare(req.body.password, user.password);
    
    if (!validPassword) {
      return res.status(400).json("Wrong password!");
    }

    const { password, ...others } = user._doc;
    res.status(200).json(others);

  } catch (err) {
    console.log("LOGIN ERROR:", err);
    res.status(500).json(err);
  }
});

// 3. UPDATE USER INTERESTS (For Onboarding)
router.put('/update-interests', async (req, res) => {
  try {
    const { email, interests } = req.body;
    
    const user = await User.findOneAndUpdate(
      { email: email },
      { interests: interests },
      { new: true }
    );

    res.status(200).json(user);
  } catch (err) {
    console.log(err);
    res.status(500).json(err);
  }
});

// 4. UPDATE PROFILE (For Edit Profile Modal) -- THIS WAS MISSING!
router.put('/update/:id', async (req, res) => {
  try {
    console.log("Updating User ID:", req.params.id); // Debug Log
    
    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      { $set: req.body }, 
      { new: true }
    );
    
    const { password, ...others } = updatedUser._doc;
    res.status(200).json(others);
  } catch (err) {
    console.log("UPDATE ERROR:", err);
    res.status(500).json(err);
  }
});

// THIS MUST BE THE LAST LINE
module.exports = router;