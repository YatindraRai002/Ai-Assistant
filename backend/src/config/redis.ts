import { createClient, RedisClientType } from 'redis';
import { logger } from '@/utils/logger';

let redisClient: RedisClientType;

/**
 * Create Redis client
 */
export const createRedisClient = (): RedisClientType => {
  const client = createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    socket: {
      reconnectStrategy: (retries) => {
        if (retries > 10) {
          logger.error('Redis connection failed after 10 retries');
          return new Error('Redis connection failed');
        }
        return Math.min(retries * 100, 3000);
      }
    }
  });

  // Handle connection events
  client.on('connect', () => {
    logger.info('Redis client connected');
  });

  client.on('ready', () => {
    logger.info('Redis client ready');
  });

  client.on('error', (error) => {
    logger.error('Redis client error:', error);
  });

  client.on('end', () => {
    logger.info('Redis client disconnected');
  });

  client.on('reconnecting', () => {
    logger.info('Redis client reconnecting...');
  });

  return client;
};

/**
 * Connect to Redis
 */
export const connectRedis = async (): Promise<void> => {
  try {
    if (!redisClient) {
      redisClient = createRedisClient();
    }

    await redisClient.connect();
    logger.info('Redis connected successfully');
  } catch (error) {
    logger.error('Redis connection failed:', error);
    throw error;
  }
};

/**
 * Disconnect from Redis
 */
export const disconnectRedis = async (): Promise<void> => {
  try {
    if (redisClient) {
      await redisClient.disconnect();
      logger.info('Redis disconnected successfully');
    }
  } catch (error) {
    logger.error('Redis disconnection failed:', error);
    throw error;
  }
};

/**
 * Get Redis client
 */
export const getRedisClient = (): RedisClientType => {
  if (!redisClient) {
    redisClient = createRedisClient();
  }
  return redisClient;
};

/**
 * Health check for Redis
 */
export const checkRedisHealth = async (): Promise<boolean> => {
  try {
    if (!redisClient) {
      return false;
    }
    
    await redisClient.ping();
    return true;
  } catch (error) {
    logger.error('Redis health check failed:', error);
    return false;
  }
};

/**
 * Cache operations
 */
export const cache = {
  /**
   * Set cache value
   */
  async set(key: string, value: any, ttl?: number): Promise<void> {
    try {
      const client = getRedisClient();
      const serializedValue = JSON.stringify(value);
      
      if (ttl) {
        await client.setEx(key, ttl, serializedValue);
      } else {
        await client.set(key, serializedValue);
      }
    } catch (error) {
      logger.error('Cache set error:', error);
      throw error;
    }
  },

  /**
   * Get cache value
   */
  async get(key: string): Promise<any> {
    try {
      const client = getRedisClient();
      const value = await client.get(key);
      
      if (value) {
        return JSON.parse(value);
      }
      
      return null;
    } catch (error) {
      logger.error('Cache get error:', error);
      throw error;
    }
  },

  /**
   * Delete cache value
   */
  async del(key: string): Promise<void> {
    try {
      const client = getRedisClient();
      await client.del(key);
    } catch (error) {
      logger.error('Cache delete error:', error);
      throw error;
    }
  },

  /**
   * Check if key exists
   */
  async exists(key: string): Promise<boolean> {
    try {
      const client = getRedisClient();
      const result = await client.exists(key);
      return result === 1;
    } catch (error) {
      logger.error('Cache exists error:', error);
      throw error;
    }
  },

  /**
   * Set expiration for key
   */
  async expire(key: string, ttl: number): Promise<void> {
    try {
      const client = getRedisClient();
      await client.expire(key, ttl);
    } catch (error) {
      logger.error('Cache expire error:', error);
      throw error;
    }
  },

  /**
   * Get TTL for key
   */
  async ttl(key: string): Promise<number> {
    try {
      const client = getRedisClient();
      return await client.ttl(key);
    } catch (error) {
      logger.error('Cache TTL error:', error);
      throw error;
    }
  },

  /**
   * Increment counter
   */
  async incr(key: string): Promise<number> {
    try {
      const client = getRedisClient();
      return await client.incr(key);
    } catch (error) {
      logger.error('Cache increment error:', error);
      throw error;
    }
  },

  /**
   * Decrement counter
   */
  async decr(key: string): Promise<number> {
    try {
      const client = getRedisClient();
      return await client.decr(key);
    } catch (error) {
      logger.error('Cache decrement error:', error);
      throw error;
    }
  },

  /**
   * Get multiple keys
   */
  async mget(keys: string[]): Promise<any[]> {
    try {
      const client = getRedisClient();
      const values = await client.mGet(keys);
      
      return values.map(value => {
        if (value) {
          try {
            return JSON.parse(value);
          } catch {
            return value;
          }
        }
        return null;
      });
    } catch (error) {
      logger.error('Cache mget error:', error);
      throw error;
    }
  },

  /**
   * Set multiple keys
   */
  async mset(keyValuePairs: Record<string, any>): Promise<void> {
    try {
      const client = getRedisClient();
      const serializedPairs: Record<string, string> = {};
      
      for (const [key, value] of Object.entries(keyValuePairs)) {
        serializedPairs[key] = JSON.stringify(value);
      }
      
      await client.mSet(serializedPairs);
    } catch (error) {
      logger.error('Cache mset error:', error);
      throw error;
    }
  },

  /**
   * Clear all cache
   */
  async flushAll(): Promise<void> {
    try {
      const client = getRedisClient();
      await client.flushAll();
    } catch (error) {
      logger.error('Cache flush all error:', error);
      throw error;
    }
  }
};

/**
 * Session operations
 */
export const session = {
  /**
   * Set session data
   */
  async set(sessionId: string, data: any, ttl: number = 3600): Promise<void> {
    const key = `session:${sessionId}`;
    await cache.set(key, data, ttl);
  },

  /**
   * Get session data
   */
  async get(sessionId: string): Promise<any> {
    const key = `session:${sessionId}`;
    return await cache.get(key);
  },

  /**
   * Delete session
   */
  async delete(sessionId: string): Promise<void> {
    const key = `session:${sessionId}`;
    await cache.del(key);
  },

  /**
   * Update session TTL
   */
  async refresh(sessionId: string, ttl: number = 3600): Promise<void> {
    const key = `session:${sessionId}`;
    await cache.expire(key, ttl);
  }
};

/**
 * Rate limiting
 */
export const rateLimit = {
  /**
   * Check rate limit
   */
  async check(key: string, limit: number, window: number): Promise<{
    allowed: boolean;
    remaining: number;
    resetTime: number;
  }> {
    try {
      const client = getRedisClient();
      const current = await client.incr(key);
      
      if (current === 1) {
        await client.expire(key, window);
      }
      
      const ttl = await client.ttl(key);
      const remaining = Math.max(0, limit - current);
      const resetTime = Date.now() + (ttl * 1000);
      
      return {
        allowed: current <= limit,
        remaining,
        resetTime
      };
    } catch (error) {
      logger.error('Rate limit check error:', error);
      // Allow request if Redis is down
      return {
        allowed: true,
        remaining: limit,
        resetTime: Date.now() + (window * 1000)
      };
    }
  }
};

/**
 * Graceful shutdown handler
 */
export const gracefulShutdown = async (): Promise<void> => {
  try {
    logger.info('Starting Redis graceful shutdown...');
    await disconnectRedis();
    logger.info('Redis graceful shutdown completed');
  } catch (error) {
    logger.error('Error during Redis graceful shutdown:', error);
  }
};

// Handle process termination
process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

export default redisClient;