/** Static content of the switch-prep plan (Dec 7, 2026 – Jan 7, 2027): DSA problems and LLD topics. Scheduling lives in `prepPlan.ts`. */

export type Problem = { title: string; pattern: string };

export type DsaTopic = 'Trees' | 'DP' | 'Graphs';

export type DsaDay = { topic: DsaTopic; problems: [Problem, Problem] };

const day = (topic: DsaTopic, a: Problem, b: Problem): DsaDay => ({ topic, problems: [a, b] });
const p = (title: string, pattern: string): Problem => ({ title, pattern });

/**
 * One entry per day, two problems each (morning slot): 11 days of trees, 14 of DP, then 7 of graphs
 * (last, so graphs are the part to trim if time runs short).
 */
export const DSA_DAYS: DsaDay[] = [
  // Trees (22)
  day('Trees', p('Binary Tree Inorder Traversal', 'Traversal: iterative with a stack'), p('Binary Tree Level Order Traversal', 'BFS by levels')),
  day('Trees', p('Binary Tree Right Side View', 'BFS / DFS by depth'), p('Binary Tree Zigzag Level Order Traversal', 'BFS + direction toggle')),
  day('Trees', p('Diameter of Binary Tree', 'Tree DFS: height + global answer'), p('Subtree of Another Tree', 'Tree matching')),
  day('Trees', p('Path Sum II', 'DFS + backtracking'), p('Count Good Nodes in Binary Tree', 'DFS carrying state')),
  day('Trees', p('Lowest Common Ancestor of a Binary Tree', 'Tree DFS'), p('Lowest Common Ancestor of a Binary Search Tree', 'BST property')),
  day('Trees', p('Validate Binary Search Tree', 'DFS with bounds'), p('Kth Smallest Element in a BST', 'Inorder traversal')),
  day('Trees', p('Construct Binary Tree from Preorder and Inorder Traversal', 'Divide and conquer + HashMap'), p('Flatten Binary Tree to Linked List', 'Reverse preorder / Morris')),
  day('Trees', p('Binary Tree Maximum Path Sum', 'Tree DP'), p('Path Sum III', 'Prefix Sum + HashMap on a tree')),
  day('Trees', p('Serialize and Deserialize Binary Tree', 'Tree design: preorder with null markers'), p('All Nodes Distance K in Binary Tree', 'Tree to graph + BFS')),
  day('Trees', p('Vertical Order Traversal of a Binary Tree', 'BFS + sort by (column, row, value)'), p('Binary Search Tree Iterator', 'Controlled inorder / design')),
  day('Trees', p('Delete Node in a BST', 'BST recursion'), p('House Robber III', 'Tree DP')),
  // DP (28)
  day('DP', p('House Robber', '1D DP'), p('Decode Ways', '1D DP on strings')),
  day('DP', p('Coin Change', 'Unbounded knapsack: min coins'), p('Coin Change II', 'Unbounded knapsack: count ways')),
  day('DP', p('Longest Increasing Subsequence', 'DP + Binary Search'), p('Maximum Product Subarray', 'DP tracking min and max')),
  day('DP', p('Word Break', 'String DP'), p('Partition Equal Subset Sum', '0/1 Knapsack')),
  day('DP', p('Target Sum', 'Knapsack / subset sum'), p('Ones and Zeroes', '2D 0/1 knapsack')),
  day('DP', p('Unique Paths II', 'Grid DP'), p('Minimum Path Sum', 'Grid DP')),
  day('DP', p('Maximal Square', 'Grid DP'), p('Triangle', 'DP with space optimisation')),
  day('DP', p('Longest Common Subsequence', '2D DP'), p('Edit Distance', '2D DP')),
  day('DP', p('Longest Palindromic Subsequence', 'Interval / string DP'), p('Palindromic Substrings', 'Expand around center / string DP')),
  day('DP', p('Distinct Subsequences', '2D string DP'), p('Interleaving String', '2D string DP')),
  day('DP', p('Best Time to Buy and Sell Stock with Cooldown', 'State-machine DP'), p('Best Time to Buy and Sell Stock IV', 'State-machine DP (k transactions)')),
  day('DP', p('Burst Balloons', 'Interval DP'), p('Minimum Cost to Cut a Stick', 'Interval DP')),
  day('DP', p('Russian Doll Envelopes', 'Sorting + LIS with Binary Search'), p('Regular Expression Matching', '2D DP on patterns')),
  day('DP', p('Partition to K Equal Sum Subsets', 'Bitmask DP / backtracking'), p('Longest Valid Parentheses', '1D DP / Stack')),
  // Graphs (14). DSU and Dijkstra come first so the two weekend extras (Accounts Merge, Path With Minimum Effort) build on them.
  day('Graphs', p('Number of Islands', 'Grid DFS / BFS'), p('Clone Graph', 'Graph DFS / BFS + HashMap')),
  day('Graphs', p('Number of Provinces', 'DSU (path compression + union by size)'), p('Redundant Connection', 'DSU cycle detection')),
  day('Graphs', p('Network Delay Time', 'Dijkstra'), p('Cheapest Flights Within K Stops', 'Modified shortest path (Bellman-Ford / BFS)')),
  day('Graphs', p('Rotting Oranges', 'Multi-source BFS'), p('Pacific Atlantic Water Flow', 'Reverse multi-source DFS / BFS')),
  day('Graphs', p('Course Schedule II', 'Topological sort + cycle detection'), p('Alien Dictionary', 'Topological sort')),
  day('Graphs', p('Word Ladder', 'BFS on implicit graph'), p('Evaluate Division', 'Weighted graph traversal')),
  day('Graphs', p('Is Graph Bipartite?', 'Graph coloring (BFS / DFS)'), p('Min Cost to Connect All Points', 'MST (Prim / Kruskal)')),
];

/**
 * A third problem on each weekend day (the user's choice: weekends can take more). Chosen for the most-asked patterns the
 * two weekday slots could not hold; each sits after the weekday topics it builds on.
 */
export const WEEKEND_EXTRAS: Record<string, Problem> = {
  '2026-12-12': p('Implement Trie (Prefix Tree)', 'Trie'),
  '2026-12-13': p('Recover Binary Search Tree', 'Inorder property of a BST'),
  '2026-12-19': p('Perfect Squares', 'Unbounded knapsack (after Coin Change)'),
  '2026-12-20': p('Maximum Subarray', "Kadane's algorithm (warm-up for Maximum Product Subarray)"),
  '2026-12-26': p('Palindrome Partitioning II', 'Palindrome DP + partition DP'),
  '2026-12-27': p('Jump Game', 'Greedy / 1D DP'),
  '2027-01-02': p('Accounts Merge', 'DSU on strings'),
  '2027-01-03': p('Path With Minimum Effort', 'Dijkstra on a grid'),
};

export type LldPart = 'design' | 'code' | 'full' | 'extend';

export type LldTopic = {
  name: string;
  /** Design patterns and ideas the exercise is about. */
  patterns: string;
  /** Java concepts picked up while coding it (learned on the fly, not up front). */
  java: string;
  designFocus: string;
  codeFocus: string;
  extensions: string;
  /** Sessions in order: one evening each. 'full' is a single longer weekend session covering design and code. */
  parts: LldPart[];
  /** Checklist of the 'extend' session (only topics with that part). */
  extendSteps?: string[];
};

/**
 * Evening topics, in practice order. Weekday topics take two evenings (design, then code); the single-session
 * ones ('full') land on weekends. 32 sessions in total, one per day from Dec 7 to Jan 7.
 */
export const LLD_TOPICS: LldTopic[] = [
  {
    name: 'Parking Lot',
    patterns: 'Strategy (pricing, spot allocation), Factory, Singleton',
    java: 'interfaces, enums, abstract classes, static factory methods, enum/holder Singleton, java.time Duration',
    designFocus: 'Vehicle, spot and ticket model; entry/exit flow; where Strategy plugs in',
    codeFocus: 'PricingStrategy and SpotAllocationStrategy implementations, VehicleFactory, ParkingLot singleton',
    extensions: 'multiple floors, EV spots, concurrent entry gates',
    parts: ['design', 'code'],
  },
  {
    name: 'Splitwise',
    patterns: 'Strategy (equal / exact / percent splits), balance tracking, debt simplification',
    java: 'HashMap and TreeMap, BigDecimal for money, PriorityQueue, streams, custom exceptions',
    designFocus: 'Users, expenses, splits and the balance sheet model',
    codeFocus: 'Split strategies that validate totals; simplify debts greedily with two heaps',
    extensions: 'groups, currencies, editing and deleting expenses',
    parts: ['design', 'code'],
  },
  {
    name: 'LRU Cache',
    patterns: 'HashMap + doubly linked list, O(1) get/put',
    java: 'generics, private static nested Node class, LinkedHashMap(accessOrder) as the shortcut',
    designFocus: 'get/put/evict flow; head and tail sentinel nodes',
    codeFocus: 'Generic LRUCache<K, V> with O(1) get, put and eviction',
    extensions: 'TTL expiry, eviction listener',
    parts: ['full'],
  },
  {
    name: 'LFU Cache',
    patterns: 'Frequency buckets of LinkedHashSet, min-frequency tracking',
    java: 'LinkedHashSet, nested maps, bounded generics',
    designFocus: 'key to value, key to frequency and frequency to keys maps; how min-frequency moves',
    codeFocus: 'O(1) LFUCache that breaks frequency ties by recency',
    extensions: 'LRU vs LFU: scan resistance and memory cost',
    parts: ['full'],
  },
  {
    name: 'Thread-safe LRU Cache',
    patterns: 'Locking: get() reorders the list, so it is a write',
    java: 'synchronized, ReentrantLock with try/finally, ReadWriteLock (and why it fails here), ConcurrentHashMap, ExecutorService',
    designFocus: 'Which operations mutate shared state; lock granularity (one lock vs striping)',
    codeFocus: 'Single-lock LRUCache plus a multi-threaded stress test',
    extensions: 'lock striping, buffered reads',
    parts: ['full'],
  },
  {
    name: 'Vending Machine',
    patterns: 'State pattern (Idle, HasMoney, Dispensing, OutOfStock)',
    java: 'enums with behavior, one class per state behind an interface, EnumMap, polymorphism over switch',
    designFocus: 'State diagram: states, events and legal transitions',
    codeFocus: 'State classes, inventory, coin handling, refund and change',
    extensions: 'maintenance mode, card payments',
    parts: ['design', 'code'],
  },
  {
    name: 'ATM',
    patterns: 'State + Chain of Responsibility (note dispensing)',
    java: 'abstract handler chain, TreeMap<Integer, Integer> for denominations, immutable value objects',
    designFocus: 'ATM states (idle, card inserted, PIN verified, transaction) and the dispenser chain',
    codeFocus: 'Card/PIN flow states, 2000 to 500 to 100 dispenser chain, insufficient cash',
    extensions: 'cash deposit, daily withdrawal limit',
    parts: ['design', 'code'],
  },
  {
    name: 'Elevator System',
    patterns: 'State + Strategy (SCAN / LOOK scheduling), multiple elevators',
    java: 'PriorityQueue / TreeSet for stops, enums, Runnable and threads for movement',
    designFocus: 'Elevator states, request types, and a dispatcher choosing an elevator',
    codeFocus: 'SCAN/LOOK stop scheduling and a dispatcher with a pluggable strategy for N elevators',
    extensions: 'peak-hour strategy, overload, maintenance',
    parts: ['design', 'code'],
  },
  {
    name: 'Text Editor with Undo/Redo',
    patterns: 'Command pattern with undo and redo stacks',
    java: 'ArrayDeque as a stack, StringBuilder, command objects that remember their own state',
    designFocus: 'Command interface, the document receiver, undo/redo stack rules',
    codeFocus: 'Insert, delete and replace commands with undo and redo (new edit clears redo)',
    extensions: 'macro / batched commands, bounded history',
    parts: ['full'],
  },
  {
    name: 'In-memory File System',
    patterns: 'Composite pattern (file / directory), recursion',
    java: 'abstract classes, TreeMap for sorted listing, recursion, path parsing with split',
    designFocus: 'FileSystemNode with File and Directory composites; path resolution',
    codeFocus: 'mkdir, create file, ls, size, search and delete using recursion',
    extensions: 'permissions, symlinks, glob search',
    parts: ['design', 'code'],
  },
  {
    name: 'Logger Framework',
    patterns: 'Singleton, Observer (appenders), log levels, optional async logging',
    java: 'enum ordinal comparison, appender interface, BlockingQueue + background thread',
    designFocus: 'Logger, LogLevel, Appender and Formatter; how one log call fans out',
    codeFocus: 'Console and file appenders, level filtering, async logging through a BlockingQueue',
    extensions: 'rolling files, per-package log levels',
    parts: ['design', 'code'],
  },
  {
    name: 'Notification System',
    patterns: 'Strategy and Factory for channels, retry with backoff, templates',
    java: 'ScheduledExecutorService, exponential backoff with jitter, placeholder templates, CompletableFuture',
    designFocus: 'Channel interface, factory, templates and retry policy',
    codeFocus: 'Email, SMS and push senders, template rendering, retry with exponential backoff',
    extensions: 'priorities, user preferences, per-channel rate limits',
    parts: ['design', 'code'],
  },
  {
    name: 'Rate Limiter',
    patterns: 'Token bucket, sliding window, per-user thread-safe maps',
    java: 'ConcurrentHashMap.computeIfAbsent, AtomicLong vs synchronized per bucket, System.nanoTime',
    designFocus: 'RateLimiter interface and the per-user state of each algorithm',
    codeFocus: 'TokenBucket and SlidingWindow limiters, thread-safe per-user map, concurrent test',
    extensions: 'fixed vs sliding window trade-offs, distributed version',
    parts: ['full'],
  },
  {
    name: 'Pub-Sub / Message Queue',
    patterns: 'Producer-consumer, blocking queues, topic subscriptions',
    java: 'BlockingQueue, ExecutorService, CopyOnWriteArrayList, queues vs wait/notify',
    designFocus: 'Topic, message, publisher and subscriber; delivery guarantees',
    codeFocus: 'Topic with a queue and worker thread per subscriber, publish and subscribe API',
    extensions: 'offsets and replay, consumer groups, backpressure',
    parts: ['design', 'code'],
  },
  {
    name: 'Task Scheduler',
    patterns: 'Priority queue, delayed execution, worker threads',
    java: 'PriorityBlockingQueue, DelayQueue, ReentrantLock + Condition, thread pools, Future',
    designFocus: 'Task, schedule time and priority, worker pool, ordering rules',
    codeFocus: 'Delayed and recurring tasks, workers that wait until the next task is due',
    extensions: 'cancellation, retries, cron-style recurrence',
    parts: ['design', 'code'],
  },
  {
    name: 'BookMyShow',
    patterns: 'Seat locking, hold timeouts, booking state lifecycle, concurrency',
    java: 'ConcurrentHashMap, one ReentrantLock per show, ScheduledExecutorService for expiry, Instant',
    designFocus: 'Movie, show and seat model; booking states HELD, CONFIRMED, EXPIRED, CANCELLED',
    codeFocus: 'Atomic seat hold with a TTL, confirm after payment, a no-double-booking test',
    extensions: 'payment failures, waitlist, pricing tiers',
    parts: ['design', 'code'],
  },
  {
    name: 'Meeting Room Scheduler',
    patterns: 'Interval overlap, conflict detection, room allocation',
    java: 'TreeMap floorKey/ceilingKey, Comparator, PriorityQueue, java.time',
    designFocus: 'Room, booking and interval model; allocation strategy',
    codeFocus: 'Overlap check, book and cancel, find a free room with a TreeMap per room',
    extensions: 'recurring meetings, capacity and amenity filters',
    parts: ['full'],
  },
  {
    name: 'Ride Sharing',
    patterns: 'Strategy (driver matching, pricing), trip state lifecycle, Observer for updates',
    java: 'enums with transitions, Observer interfaces, ConcurrentHashMap, synchronized assignment, Comparator',
    designFocus: 'Rider, driver and trip model; states REQUESTED, MATCHED, STARTED, COMPLETED, CANCELLED',
    codeFocus: 'MatchingStrategy (nearest driver), PricingStrategy and trip state transitions',
    extensions: 'surge pricing, pooled rides',
    parts: ['design', 'code', 'extend'],
    extendSteps: [
      'Observer notifications for rider and driver',
      'Atomic driver assignment (no double booking)',
      'Cancellation, timeout and surge pricing',
      'Discuss extensions: pooled rides, ETA accuracy',
    ],
  },
  {
    name: 'Food Delivery',
    patterns: 'Reuse Ride Sharing: Strategy for partner matching and pricing, order state lifecycle, Observer',
    java: 'composition over inheritance, generics for a shared lifecycle, builders',
    designFocus: 'Restaurant, menu, order and delivery partner on the Ride Sharing framework',
    codeFocus: 'Order state lifecycle, delivery partner matching and ETA-based pricing',
    extensions: 'batching orders, restaurant prep-time delays',
    parts: ['full'],
  },
];
