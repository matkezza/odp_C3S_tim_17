import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";

import { ConsoleLoggerService } from "./Services/logger/ConsoleLoggerService";
import { DbManager } from "./Database/connection/DbConnectionPool";

import { UserRepository } from "./Database/repositories/users/UserRepository";
import { EntityRepository } from "./Database/repositories/entity/EntityRepository";
import { CommunityRepository } from "./Database/repositories/community/CommunityRepository";
import { PostRepository } from "./Database/repositories/post/PostRepository";
import { CommentRepository } from "./Database/repositories/comment/CommentRepository";
import { AuditRepository } from "./Database/audit/AuditRepository";
import { AuditLogRepository } from "./Database/repositories/audit/AuditLogRepository";

import { AuthService } from "./Services/auth/AuthService";
import { UserService } from "./Services/users/UserService";
import { EntityService } from "./Services/entity/EntityService";
import { CommunityService } from "./Services/community/CommunityService";
import { PostService } from "./Services/post/PostService";
import { CommentService } from "./Services/comment/CommentService";
import { AuditLogService } from "./Services/audit/AuditLogService";

import { AuthController } from "./WebAPI/controllers/AuthController";
import { UserController } from "./WebAPI/controllers/UserController";
import { EntityController } from "./WebAPI/controllers/EntityController";
import { HealthController } from "./WebAPI/controllers/HealthController";
import { CommunityController } from "./WebAPI/controllers/CommunityController";
import { PostController } from "./WebAPI/controllers/PostController";
import { CommentController } from "./WebAPI/controllers/CommentController";
import { AuditLogController } from "./WebAPI/controllers/AuditLogController";

// import { ITagRepository } from "./Domain/repositories/tag/ITagRepository";
import { TagService } from "./Services/tag/TagService";
import { TagController } from "./WebAPI/controllers/TagController";
import { TagRepository } from "./Database/repositories/tag/TagRepository";

export const logger = new ConsoleLoggerService();
export const db = new DbManager(logger);

// Repositories
const userRepo = new UserRepository(db, logger);
const entityRepo = new EntityRepository(db, logger);
const communityRepo = new CommunityRepository(db, logger);
const auditLogRepo = new AuditLogRepository(db, logger);
const postRepository = new PostRepository(db, logger);
const commentRepository = new CommentRepository(db, logger);
const auditRepository = new AuditRepository(db, logger);
const tagRepository = new TagRepository(db, logger);

// Services
const authService = new AuthService(userRepo);
const userService = new UserService(userRepo, auditRepository);
const entityService = new EntityService(entityRepo);
const communityService = new CommunityService(communityRepo, auditRepository);
const auditLogService = new AuditLogService(auditLogRepo);
const postService = new PostService(
  postRepository,
  communityRepo,
  auditRepository,
);
const tagService = new TagService(tagRepository, auditRepository);
const commentService = new CommentService(
  commentRepository,
  postRepository,
  communityRepo,
  auditRepository,
);

// Express
const app = express();
app.use(express.json());
app.use(cors({ origin: process.env.CLIENT_URL ?? "*" }));

console.log("APP.TS LOADED FROM:", __filename);

app.get("/__debug", (req, res) => {
  res.json({
    message: "THIS IS THE SERVER I AM RUNNING",
    file: __filename,
    time: new Date().toISOString(),
  });
});

app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.use("/api/v1", new AuthController(authService, auditRepository).getRouter());
app.use("/api/v1", new UserController(userService).getRouter());
app.use("/api/v1", new EntityController(entityService).getRouter());
app.use("/api/v1", new HealthController(db, auditRepository).getRouter());
app.use("/api/v1", new CommunityController(communityService).getRouter());
app.use("/api/v1", new AuditLogController(auditLogService).getRouter());
app.use("/api/v1/posts", new PostController(postService).getRouter());
app.use("/api/v1/comments", new CommentController(commentService).getRouter());
app.use("/api/v1", new TagController(tagService).getRouter());
export default app;
