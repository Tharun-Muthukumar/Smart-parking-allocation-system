const ADMIN_CREDENTIALS = [
  { username: 'tharun', password: '123' },
  { username: 'admin', password: 'admin123' }
];

async function login(req, res, next) {
  try {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '').trim();

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required.'
      });
    }

    const matchingAdmin = ADMIN_CREDENTIALS.find(
      (admin) => username.toLowerCase() === admin.username && password === admin.password
    );

    if (!matchingAdmin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid admin credentials.'
      });
    }

    req.session.admin = {
      username: matchingAdmin.username
    };

    return res.json({
      success: true,
      message: 'Login successful.',
      admin: req.session.admin
    });
  } catch (error) {
    next(error);
  }
}

function getSession(req, res) {
  return res.json({
    success: true,
    authenticated: Boolean(req.session && req.session.admin),
    admin: req.session?.admin || null
  });
}

function logout(req, res, next) {
  if (!req.session) {
    return res.json({
      success: true,
      message: 'Logged out.'
    });
  }

  req.session.destroy((error) => {
    if (error) {
      return next(error);
    }

    return res.json({
      success: true,
      message: 'Logged out.'
    });
  });
}

module.exports = {
  login,
  getSession,
  logout
};
