/**
 * WebSocket Service
 * Real-time bidirectional communication using Socket.io
 *
 * Features:
 * - Room-based messaging
 * - User authentication
 * - Event broadcasting
 * - Private messaging
 * - Presence tracking
 * - Namespace isolation
 */

import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { winstonLogger } from '../utils/winstonLogger.js';

// ============================================================================
// TYPES
// ============================================================================

export interface WebSocketUser {
  userId: string;
  socketId: string;
  connectedAt: Date;
  rooms: string[];
  metadata?: Record<string, any>;
}

export interface WebSocketMessage {
  event: string;
  data: any;
  from?: string;
  to?: string | string[];
  room?: string;
  timestamp: Date;
}

// ============================================================================
// WEBSOCKET SERVICE
// ============================================================================

class WebSocketService {
  private io: SocketIOServer | null = null;
  private users: Map<string, WebSocketUser> = new Map();
  private socketToUser: Map<string, string> = new Map();

  /**
   * Initialize WebSocket server
   */
  initialize(httpServer: HTTPServer): SocketIOServer {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: process.env.CLIENT_URL || '*',
        methods: ['GET', 'POST'],
        credentials: true,
      },
      pingTimeout: 60000,
      pingInterval: 25000,
    });

    this.setupEventHandlers();
    winstonLogger.info('✅ WebSocket service initialized', { module: 'WebSocket' });

    return this.io;
  }

  /**
   * Setup Socket.io event handlers
   */
  private setupEventHandlers(): void {
    if (!this.io) return;

    // Main namespace
    this.io.on('connection', (socket: Socket) => {
      this.handleConnection(socket);
    });

    // Field Service namespace
    const fieldServiceNS = this.io.of('/field-service');
    fieldServiceNS.on('connection', (socket: Socket) => {
      this.handleFieldServiceConnection(socket);
    });

    // Legal namespace
    const legalNS = this.io.of('/legal');
    legalNS.on('connection', (socket: Socket) => {
      this.handleLegalConnection(socket);
    });
  }

  /**
   * Handle new socket connection
   */
  private handleConnection(socket: Socket): void {
    winstonLogger.info('Client connected', {
      module: 'WebSocket',
      socketId: socket.id,
      ip: socket.handshake.address,
    });

    // Authentication
    socket.on('authenticate', (data: { userId: string; token?: string }) => {
      this.authenticateUser(socket, data.userId, data.token);
    });

    // Join room
    socket.on('join_room', (room: string) => {
      this.joinRoom(socket, room);
    });

    // Leave room
    socket.on('leave_room', (room: string) => {
      this.leaveRoom(socket, room);
    });

    // Broadcast to room
    socket.on('room_message', (data: { room: string; event: string; payload: any }) => {
      this.broadcastToRoom(data.room, data.event, data.payload, socket.id);
    });

    // Private message
    socket.on('private_message', (data: { to: string; event: string; payload: any }) => {
      this.sendPrivateMessage(data.to, data.event, data.payload, socket.id);
    });

    // Disconnect
    socket.on('disconnect', (reason: string) => {
      this.handleDisconnect(socket, reason);
    });

    // Error handling
    socket.on('error', (error: Error) => {
      winstonLogger.error('Socket error', {
        module: 'WebSocket',
        socketId: socket.id,
        error: {
          message: error.message,
          stack: error.stack,
        },
      });
    });
  }

  /**
   * Handle Field Service namespace connection
   */
  private handleFieldServiceConnection(socket: Socket): void {
    winstonLogger.info('Field Service client connected', {
      module: 'WebSocket:FieldService',
      socketId: socket.id,
    });

    // Dispatch board updates
    socket.on('subscribe_dispatch', (dispatcherId: string) => {
      socket.join(`dispatcher:${dispatcherId}`);
    });

    // Job updates
    socket.on('subscribe_job', (jobId: string) => {
      socket.join(`job:${jobId}`);
    });

    // Technician location updates
    socket.on('technician_location', (data: { technicianId: string; lat: number; lng: number }) => {
      this.broadcastToRoom('field-service', 'technician_location_update', data, socket.id);
    });

    socket.on('disconnect', () => {
      winstonLogger.debug('Field Service client disconnected', {
        module: 'WebSocket:FieldService',
        socketId: socket.id,
      });
    });
  }

  /**
   * Handle Legal namespace connection
   */
  private handleLegalConnection(socket: Socket): void {
    winstonLogger.info('Legal client connected', {
      module: 'WebSocket:Legal',
      socketId: socket.id,
    });

    // Client portal updates
    socket.on('subscribe_client', (clientId: string) => {
      socket.join(`client:${clientId}`);
    });

    // Matter updates
    socket.on('subscribe_matter', (matterId: string) => {
      socket.join(`matter:${matterId}`);
    });

    socket.on('disconnect', () => {
      winstonLogger.debug('Legal client disconnected', {
        module: 'WebSocket:Legal',
        socketId: socket.id,
      });
    });
  }

  /**
   * Authenticate user
   */
  private authenticateUser(socket: Socket, userId: string, token?: string): void {
    // TODO: Validate token if provided

    const user: WebSocketUser = {
      userId,
      socketId: socket.id,
      connectedAt: new Date(),
      rooms: [],
    };

    this.users.set(userId, user);
    this.socketToUser.set(socket.id, userId);

    socket.emit('authenticated', { userId, socketId: socket.id });

    winstonLogger.info('User authenticated', {
      module: 'WebSocket',
      userId,
      socketId: socket.id,
    });
  }

  /**
   * Join a room
   */
  private joinRoom(socket: Socket, room: string): void {
    socket.join(room);

    const userId = this.socketToUser.get(socket.id);
    if (userId) {
      const user = this.users.get(userId);
      if (user && !user.rooms.includes(room)) {
        user.rooms.push(room);
      }
    }

    winstonLogger.debug('User joined room', {
      module: 'WebSocket',
      socketId: socket.id,
      userId,
      room,
    });

    // Notify room members
    socket.to(room).emit('user_joined', { userId, room });
  }

  /**
   * Leave a room
   */
  private leaveRoom(socket: Socket, room: string): void {
    socket.leave(room);

    const userId = this.socketToUser.get(socket.id);
    if (userId) {
      const user = this.users.get(userId);
      if (user) {
        user.rooms = user.rooms.filter(r => r !== room);
      }
    }

    winstonLogger.debug('User left room', {
      module: 'WebSocket',
      socketId: socket.id,
      userId,
      room,
    });

    // Notify room members
    socket.to(room).emit('user_left', { userId, room });
  }

  /**
   * Broadcast to room
   */
  private broadcastToRoom(room: string, event: string, data: any, excludeSocketId?: string): void {
    if (!this.io) return;

    if (excludeSocketId) {
      this.io.to(room).except(excludeSocketId).emit(event, data);
    } else {
      this.io.to(room).emit(event, data);
    }
  }

  /**
   * Send private message to user
   */
  private sendPrivateMessage(toUserId: string, event: string, data: any, fromSocketId?: string): void {
    const toUser = this.users.get(toUserId);
    if (!toUser) {
      winstonLogger.warn('Private message failed: user not found', {
        module: 'WebSocket',
        toUserId,
      });
      return;
    }

    if (!this.io) return;

    this.io.to(toUser.socketId).emit(event, data);

    winstonLogger.debug('Private message sent', {
      module: 'WebSocket',
      from: fromSocketId,
      to: toUserId,
      event,
    });
  }

  /**
   * Handle disconnect
   */
  private handleDisconnect(socket: Socket, reason: string): void {
    const userId = this.socketToUser.get(socket.id);

    if (userId) {
      this.users.delete(userId);
      this.socketToUser.delete(socket.id);

      winstonLogger.info('User disconnected', {
        module: 'WebSocket',
        userId,
        socketId: socket.id,
        reason,
      });
    } else {
      winstonLogger.debug('Client disconnected', {
        module: 'WebSocket',
        socketId: socket.id,
        reason,
      });
    }
  }

  // ============================================================================
  // PUBLIC API
  // ============================================================================

  /**
   * Broadcast event to all connected clients
   */
  broadcast(event: string, data: any): void {
    if (!this.io) return;
    this.io.emit(event, data);
  }

  /**
   * Send event to specific room
   */
  emitToRoom(room: string, event: string, data: any): void {
    this.broadcastToRoom(room, event, data);
  }

  /**
   * Send event to specific user
   */
  emitToUser(userId: string, event: string, data: any): void {
    this.sendPrivateMessage(userId, event, data);
  }

  /**
   * Send to namespace
   */
  emitToNamespace(namespace: string, event: string, data: any): void {
    if (!this.io) return;
    this.io.of(namespace).emit(event, data);
  }

  /**
   * Get online users count
   */
  getOnlineUsersCount(): number {
    return this.users.size;
  }

  /**
   * Get user by ID
   */
  getUser(userId: string): WebSocketUser | undefined {
    return this.users.get(userId);
  }

  /**
   * Check if user is online
   */
  isUserOnline(userId: string): boolean {
    return this.users.has(userId);
  }

  /**
   * Get all users in room
   */
  async getUsersInRoom(room: string): Promise<string[]> {
    if (!this.io) return [];

    const sockets = await this.io.in(room).fetchSockets();
    return sockets.map(s => this.socketToUser.get(s.id)).filter(Boolean) as string[];
  }

  /**
   * Get Socket.io instance
   */
  getIO(): SocketIOServer | null {
    return this.io;
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const websocketService = new WebSocketService();
export default websocketService;
