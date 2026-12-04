
const config = require('./config/env');

const UserRepository = require('./repositories/UserRepository');
const TokenRepository = require('./repositories/TokenRepository');
const ProjectRepository = require('./repositories/ProjectRepository');
const LabelRepository = require('./repositories/LabelRepository');
const IssueRepository = require('./repositories/IssueRepository');
const CommentRepository = require('./repositories/CommentRepository');

const AuthService = require('./services/AuthService');
const ProjectService = require('./services/ProjectService');
const LabelService = require('./services/LabelService');
const IssueService = require('./services/IssueService');
const CommentService = require('./services/CommentService');
const UserService = require('./services/UserService');

const AuthController = require('./controllers/AuthController');
const ProjectController = require('./controllers/ProjectController');
const IssueController = require('./controllers/IssueController');
const CommentController = require('./controllers/CommentController');
const UserController = require('./controllers/UserController');

const createAuthMiddleware = require('./middleware/auth');

function buildContainer() {
 
  const userRepository = new UserRepository();
  const tokenRepository = new TokenRepository();
  const projectRepository = new ProjectRepository();
  const labelRepository = new LabelRepository();
  const issueRepository = new IssueRepository();
  const commentRepository = new CommentRepository();

 
  const authService = new AuthService({ userRepository, tokenRepository, config });
  const authMiddleware = createAuthMiddleware(authService);
  const authController = new AuthController({ authService });

 
  const projectService = new ProjectService({ projectRepository, userRepository, issueRepository, commentRepository, labelRepository });
  const labelService = new LabelService({ labelRepository, projectRepository, issueRepository });
  const projectController = new ProjectController({ projectService, labelService });

  
  const issueService = new IssueService({ issueRepository, projectRepository, labelRepository, commentRepository });
  const issueController = new IssueController({ issueService });

  const commentService = new CommentService({ commentRepository, issueRepository, projectRepository });
  const commentController = new CommentController({ commentService });

  
  const userService = new UserService({ userRepository, projectRepository, issueRepository });
  const userController = new UserController({ userService });

  
  return { config, authMiddleware, authController, projectController, issueController, commentController, userController };
}

module.exports = buildContainer;