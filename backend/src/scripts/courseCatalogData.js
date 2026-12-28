export const categorySeeds = [
  {
    name: "Web Development",
    slug: "web-development",
    description: "Build accessible, responsive websites and modern browser applications.",
    image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Java Programming",
    slug: "java-programming",
    description: "Learn Java fundamentals, enterprise APIs, and server-side development.",
    image: "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Python Programming",
    slug: "python-programming",
    description: "Develop practical Python skills for scripting, data, and application development.",
    image: "https://images.unsplash.com/photo-1526379879527-8559ecfcaec0?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Data Structures and Algorithms",
    slug: "data-structures-algorithms",
    description: "Analyze data structures and design efficient algorithms.",
    image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Database Management",
    slug: "database-management",
    description: "Model, query, and operate relational and document databases.",
    image: "https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Artificial Intelligence",
    slug: "artificial-intelligence",
    description: "Explore intelligent applications, generative models, and responsible AI.",
    image: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Machine Learning",
    slug: "machine-learning",
    description: "Build and evaluate data-driven predictive models.",
    image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Full Stack Development",
    slug: "full-stack-development",
    description: "Connect frontend experiences to production-ready backend services.",
    image: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "DevOps",
    slug: "devops",
    description: "Automate software delivery, deployment, and operational practices.",
    image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Computer Science Fundamentals",
    slug: "computer-science-fundamentals",
    description: "Understand the systems and networks that power modern computing.",
    image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80",
  },
];

const lesson = (title, description) => ({ title, description });
const moduleSeed = (title, description, lessons) => ({ title, description, lessons });

export const courseSeeds = [
  {
    key: "html-css-javascript",
    title: "Complete HTML, CSS and JavaScript",
    description: "Build accessible, responsive websites from semantic HTML through interactive JavaScript, with practical projects that connect the browser fundamentals.",
    instructor: "elena.instructor@learnai.demo",
    category: "Web Development",
    difficulty: "beginner",
    duration: 540,
    thumbnail: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80",
    objectives: ["Structure pages with semantic HTML", "Build responsive layouts with modern CSS", "Add accessible interactions with JavaScript"],
    prerequisites: ["Comfort using a computer and web browser"],
    reference: "https://developer.mozilla.org/en-US/docs/Learn",
    modules: [
      moduleSeed("Semantic HTML Foundations", "Create meaningful, accessible document structures and connect common page elements.", [
        lesson("Document structure and semantic elements", "Organize headings, sections, navigation, and page landmarks so content is clear to people and browsers."),
        lesson("Links, images, and accessible forms", "Add useful links and images, then label form controls for keyboard and assistive-technology users."),
      ]),
      moduleSeed("Responsive CSS Layout", "Use the cascade, reusable rules, and layout primitives to make interfaces adapt across screen sizes.", [
        lesson("Selectors, cascade, and box model", "Reason about selector specificity, inheritance, spacing, sizing, and predictable component styles."),
        lesson("Flexbox, Grid, and responsive breakpoints", "Choose layout systems and use fluid sizing and breakpoints to support narrow and wide screens."),
      ]),
      moduleSeed("JavaScript for the Browser", "Connect user actions to application state and validate behavior with browser tools.", [
        lesson("Values, functions, and DOM events", "Use variables, functions, and event listeners to transform user actions into interface updates."),
        lesson("Form validation and a small web project", "Build a usable interactive form, validate input, and inspect errors with browser developer tools."),
      ]),
    ],
  },
  {
    key: "react-beginner-advanced",
    title: "React.js from Beginner to Advanced",
    description: "Progress from component fundamentals to typed, tested React applications with routing, asynchronous data, and maintainable state.",
    instructor: "elena.instructor@learnai.demo",
    category: "Web Development",
    difficulty: "intermediate",
    duration: 720,
    thumbnail: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=1200&q=80",
    objectives: ["Compose reusable React components", "Manage state and side effects safely", "Build and test a routed application"],
    prerequisites: ["Basic JavaScript and HTML/CSS", "Familiarity with ES modules"],
    reference: "https://react.dev/learn",
    modules: [
      moduleSeed("Components and State", "Design component boundaries and represent interface state with predictable updates.", [
        lesson("JSX, component composition, and props", "Build small components and pass explicit data and callbacks through their props."),
        lesson("State, events, and controlled inputs", "Use state for changing UI data and connect form controls to reliable event handling."),
      ]),
      moduleSeed("Effects and Application Data", "Synchronize with external systems while guarding against stale asynchronous responses.", [
        lesson("Effects, cleanup, and dependency design", "Identify when an effect is needed and clean up subscriptions or obsolete requests."),
        lesson("Fetching data and representing request states", "Model loading, success, empty, and error states while integrating an API."),
      ]),
      moduleSeed("Production React Patterns", "Add navigation, type-safe contracts, and focused tests to a multi-page application.", [
        lesson("Routing and shared layouts", "Connect route parameters, nested layouts, and navigation without duplicating page structure."),
        lesson("Type-safe components and interaction tests", "Use typed props and test user-visible behavior for a representative feature."),
      ]),
    ],
  },
  {
    key: "node-express-backend",
    title: "Node.js and Express.js Backend Development",
    description: "Create secure REST services with Node.js and Express, including validation, persistence, authentication boundaries, and automated tests.",
    instructor: "elena.instructor@learnai.demo",
    category: "Web Development",
    difficulty: "intermediate",
    duration: 660,
    thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80",
    objectives: ["Design REST endpoints and middleware", "Validate and persist API data", "Test and secure backend routes"],
    prerequisites: ["JavaScript fundamentals", "Basic HTTP request and response concepts"],
    reference: "https://expressjs.com/en/guide/routing.html",
    modules: [
      moduleSeed("Node and HTTP Essentials", "Understand the runtime, module system, and request lifecycle behind a backend service.", [
        lesson("Node modules, packages, and configuration", "Organize server code into modules and load environment-specific configuration safely."),
        lesson("HTTP methods, status codes, and JSON APIs", "Map resource operations to HTTP semantics and return consistent JSON responses."),
      ]),
      moduleSeed("Express API Construction", "Build maintainable routes and middleware with explicit validation and error handling.", [
        lesson("Routers, middleware, and request validation", "Separate route concerns and reject malformed request data before business logic runs."),
        lesson("Async handlers and centralized errors", "Propagate asynchronous failures and return useful, consistent error responses."),
      ]),
      moduleSeed("Persistence and Security", "Protect data access and verify important API behavior with focused tests.", [
        lesson("Data models and service boundaries", "Keep persistence operations and business rules separate from HTTP controllers."),
        lesson("Authentication, authorization, and API tests", "Check identity and permissions independently, then test allowed and denied requests."),
      ]),
    ],
  },
  {
    key: "mern-stack-development",
    title: "Complete MERN Stack Development",
    description: "Develop a full-stack application with MongoDB, Express, React, and Node.js, from data modeling to deployment-ready API integration.",
    instructor: "elena.instructor@learnai.demo",
    category: "Full Stack Development",
    difficulty: "intermediate",
    duration: 840,
    thumbnail: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80",
    objectives: ["Connect a React client to an Express API", "Model application data in MongoDB", "Implement secure full-stack workflows"],
    prerequisites: ["JavaScript fundamentals", "Basic React and HTTP knowledge"],
    reference: "https://www.mongodb.com/docs/manual/",
    modules: [
      moduleSeed("MERN Architecture and Data Models", "Plan how client, API, and database responsibilities fit together in a full-stack application.", [
        lesson("Application boundaries and API contracts", "Define resources, request shapes, and ownership boundaries before implementation."),
        lesson("MongoDB documents, indexes, and Mongoose models", "Represent related application data and add indexes for common access patterns."),
      ]),
      moduleSeed("Express Services and React Client", "Implement server workflows and connect them to responsive React interfaces.", [
        lesson("REST endpoints and validation", "Build validated routes that enforce access rules before reading or changing records."),
        lesson("React forms, API services, and feedback", "Integrate reusable API clients and present loading, success, and error states."),
      ]),
      moduleSeed("Full-Stack Quality and Delivery", "Verify end-to-end behavior and prepare environment-safe deployment settings.", [
        lesson("Authentication and ownership checks", "Protect private actions with authenticated identity and server-side resource ownership."),
        lesson("Integration testing and deployment configuration", "Exercise cross-layer workflows and configure secrets and service URLs outside source code."),
      ]),
    ],
  },
  {
    key: "core-java-programming",
    title: "Core Java Programming",
    description: "Learn Java syntax, object-oriented design, collections, exceptions, and testing through small programs that build toward a dependable command-line application.",
    instructor: "marcus.instructor@learnai.demo",
    category: "Java Programming",
    difficulty: "beginner",
    duration: 600,
    thumbnail: "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=1200&q=80",
    objectives: ["Write and run Java programs", "Apply object-oriented principles", "Use collections and exceptions to model application behavior"],
    prerequisites: ["No prior Java experience required", "Ability to install a JDK"],
    reference: "https://dev.java/learn/",
    modules: [
      moduleSeed("Java Setup and Language Basics", "Set up the JDK and understand the structure and execution of a small Java program.", [
        lesson("JDK, JVM, and the first Java program", "Distinguish development tools from runtime behavior and compile a simple Java class."),
        lesson("Variables, types, operators, and control flow", "Choose suitable primitive and reference types and express decisions with readable control flow."),
      ]),
      moduleSeed("Methods, Arrays, and Classes", "Break a program into testable methods and represent related data using classes.", [
        lesson("Methods, parameters, and arrays", "Define method contracts and process ordered data using arrays and loops."),
        lesson("Classes, objects, constructors, and encapsulation", "Protect object state behind constructors and methods with clear responsibilities."),
      ]),
      moduleSeed("Object-Oriented Java", "Use inheritance and interfaces carefully while handling errors and collections.", [
        lesson("Inheritance, interfaces, and polymorphism", "Select an abstraction that enables interchangeable implementations without tight coupling."),
        lesson("Collections, exceptions, and unit testing", "Use collection types, handle exceptional cases, and verify behavior with focused tests."),
      ]),
    ],
  },
  {
    key: "advanced-java-jdbc",
    title: "Advanced Java and JDBC",
    description: "Strengthen Java application design with generics, streams, concurrency fundamentals, and reliable relational database access through JDBC.",
    instructor: "marcus.instructor@learnai.demo",
    category: "Java Programming",
    difficulty: "advanced",
    duration: 720,
    thumbnail: "https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?auto=format&fit=crop&w=1200&q=80",
    objectives: ["Use generics and streams effectively", "Access relational databases with JDBC", "Manage transactions and concurrent work safely"],
    prerequisites: ["Core Java and object-oriented programming", "Basic SQL and relational database concepts"],
    reference: "https://docs.oracle.com/javase/tutorial/jdbc/",
    modules: [
      moduleSeed("Advanced Language Features", "Apply type-safe abstractions and functional operations without obscuring program behavior.", [
        lesson("Generics and bounded type parameters", "Create reusable APIs that preserve compile-time type information."),
        lesson("Lambdas, streams, and optional values", "Transform collections with readable pipelines and handle absent values explicitly."),
      ]),
      moduleSeed("JDBC Data Access", "Connect Java code to relational data using safe statements and explicit resource management.", [
        lesson("Connections, prepared statements, and mapping", "Execute parameterized SQL and map returned rows into domain objects."),
        lesson("Transactions and resource lifecycle", "Commit or roll back related operations and close database resources reliably."),
      ]),
      moduleSeed("Concurrency and Application Reliability", "Reason about shared state and verify database-backed behavior.", [
        lesson("Threads, executors, and synchronization", "Use managed task execution and protect shared mutable state from race conditions."),
        lesson("Repository testing and failure handling", "Test data-access behavior and distinguish transient failures from invalid requests."),
      ]),
    ],
  },
  {
    key: "spring-boot-rest",
    title: "Spring Boot and REST API Development",
    description: "Build structured Java services with Spring Boot, validation, persistence, authentication concepts, and tests for real API behavior.",
    instructor: "marcus.instructor@learnai.demo",
    category: "Java Programming",
    difficulty: "intermediate",
    duration: 780,
    thumbnail: "https://images.unsplash.com/photo-1553877522-43269d4ea984?auto=format&fit=crop&w=1200&q=80",
    objectives: ["Build REST controllers with Spring Boot", "Persist data through Spring Data", "Validate and test service behavior"],
    prerequisites: ["Core Java programming", "Basic HTTP and SQL concepts"],
    reference: "https://spring.io/guides",
    modules: [
      moduleSeed("Spring Boot Foundations", "Create an application with clear dependency injection and configuration boundaries.", [
        lesson("Project structure and dependency injection", "Organize controllers and services and understand how Spring supplies dependencies."),
        lesson("Configuration, profiles, and application startup", "Separate local configuration from deployment settings and secrets."),
      ]),
      moduleSeed("REST and Persistence", "Design resource endpoints and persist validated domain data.", [
        lesson("Controllers, DTOs, and validation", "Define request and response contracts that prevent persistence details leaking to clients."),
        lesson("Entities, repositories, and database migrations", "Map domain data and evolve schema changes in a controlled way."),
      ]),
      moduleSeed("Security and Verification", "Apply route protections and prove expected behavior with automated tests.", [
        lesson("Authentication and method-level authorization", "Distinguish who a caller is from what the caller is permitted to do."),
        lesson("Controller tests and API error responses", "Test valid and invalid requests and provide stable error formats."),
      ]),
    ],
  },
  {
    key: "python-beginners",
    title: "Python Programming for Beginners",
    description: "Start programming with Python through practical work with variables, control flow, functions, collections, files, and simple tests.",
    instructor: "marcus.instructor@learnai.demo",
    category: "Python Programming",
    difficulty: "beginner",
    duration: 540,
    thumbnail: "https://images.unsplash.com/photo-1526379879527-8559ecfcaec0?auto=format&fit=crop&w=1200&q=80",
    objectives: ["Write readable Python programs", "Use functions and built-in collections", "Read files and test common cases"],
    prerequisites: ["No prior programming experience required"],
    reference: "https://docs.python.org/3/tutorial/",
    modules: [
      moduleSeed("Python Syntax and Data", "Learn the interactive workflow and build a mental model of Python values and expressions.", [
        lesson("Running Python and working with values", "Use the interpreter and scripts, then inspect strings, numbers, booleans, and conversions."),
        lesson("Conditions, loops, and basic input", "Translate everyday decisions into branching and iteration with safe input handling."),
      ]),
      moduleSeed("Functions and Collections", "Decompose problems into reusable functions and select appropriate collection types.", [
        lesson("Functions, parameters, and return values", "Define small units of work and make their input and output contracts explicit."),
        lesson("Lists, dictionaries, and comprehensions", "Store related data and transform it with readable collection operations."),
      ]),
      moduleSeed("Files and Practical Programs", "Handle external data and build confidence through repeatable checks.", [
        lesson("Reading and writing text and CSV files", "Process files with explicit encodings and context-managed resource handling."),
        lesson("Exceptions, modules, and introductory testing", "Report expected failures clearly, organize code, and test representative scenarios."),
      ]),
    ],
  },
  {
    key: "machine-learning-fundamentals",
    title: "Machine Learning Fundamentals",
    description: "Understand the end-to-end machine learning workflow, from preparing data and choosing a baseline to evaluating models and avoiding leakage.",
    instructor: "marcus.instructor@learnai.demo",
    category: "Machine Learning",
    difficulty: "intermediate",
    duration: 660,
    thumbnail: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80",
    objectives: ["Prepare data for supervised learning", "Compare classification and regression models", "Evaluate generalization without data leakage"],
    prerequisites: ["Basic Python", "Foundational algebra and descriptive statistics"],
    reference: "https://scikit-learn.org/stable/user_guide.html",
    modules: [
      moduleSeed("Data and Learning Problems", "Frame a practical question as a measurable prediction task.", [
        lesson("Features, labels, and train-test splits", "Identify predictors and outcomes, then reserve held-out data for fair evaluation."),
        lesson("Cleaning, encoding, and data leakage", "Build preprocessing steps that use training data only and avoid target leakage."),
      ]),
      moduleSeed("Baseline Models", "Train interpretable starter models and compare their behavior to a useful baseline.", [
        lesson("Regression and error metrics", "Fit a regression model and interpret error metrics in the context of the prediction task."),
        lesson("Classification, thresholds, and confusion matrices", "Measure class-specific outcomes and choose thresholds based on practical costs."),
      ]),
      moduleSeed("Validation and Responsible Use", "Tune models cautiously and communicate limitations that affect real users.", [
        lesson("Cross-validation and model comparison", "Compare candidate models using repeatable validation rather than a single lucky split."),
        lesson("Bias, interpretability, and deployment checks", "Inspect subgroup performance and define monitoring before a model is used."),
      ]),
    ],
  },
  {
    key: "generative-ai-llms",
    title: "Generative AI and Large Language Models",
    description: "Learn how language models are used in applications, then design grounded prompts, retrieval workflows, and measurable safety checks.",
    instructor: "marcus.instructor@learnai.demo",
    category: "Artificial Intelligence",
    difficulty: "intermediate",
    duration: 600,
    thumbnail: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80",
    objectives: ["Explain language-model generation at a practical level", "Build structured prompts and retrieval workflows", "Evaluate model output and protect sensitive data"],
    prerequisites: ["Basic programming concepts", "No prior machine learning experience required"],
    reference: "https://platform.openai.com/docs/guides",
    modules: [
      moduleSeed("Language Model Concepts", "Understand model inputs and outputs well enough to make informed application decisions.", [
        lesson("Tokens, context windows, and generation", "Explain how input length and probabilistic generation shape the output of a model."),
        lesson("Prompt structure and reliable instructions", "Separate instructions, user input, and trusted context in a clear prompt design."),
      ]),
      moduleSeed("Grounded AI Applications", "Connect model generation to approved information and enforce predictable response shapes.", [
        lesson("Embeddings, retrieval, and source grounding", "Retrieve relevant material and provide it as evidence instead of relying on unsupported memory."),
        lesson("Structured outputs and tool boundaries", "Validate model-produced data and constrain tools to authorized operations."),
      ]),
      moduleSeed("Evaluation and Safety", "Measure answer quality and design controls for privacy and misuse.", [
        lesson("Evaluation datasets and failure analysis", "Use representative examples to track factuality, relevance, and regressions."),
        lesson("Privacy, prompt injection, and safe fallback behavior", "Protect secrets, treat retrieved content as untrusted, and state when sources are insufficient."),
      ]),
    ],
  },
  {
    key: "dsa-java",
    title: "Data Structures and Algorithms in Java",
    description: "Practice selecting data structures, analyzing complexity, and implementing core algorithms in Java with clear correctness reasoning.",
    instructor: "elena.instructor@learnai.demo",
    category: "Data Structures and Algorithms",
    difficulty: "intermediate",
    duration: 720,
    thumbnail: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80",
    objectives: ["Analyze time and space complexity", "Implement core collections and search algorithms", "Choose data structures based on operation needs"],
    prerequisites: ["Java syntax, methods, and classes", "Comfort with arrays and loops"],
    reference: "https://docs.oracle.com/javase/tutorial/collections/",
    modules: [
      moduleSeed("Complexity and Linear Structures", "Estimate algorithm cost and build a foundation with sequential data.", [
        lesson("Big-O reasoning and input growth", "Compare time and space costs as input size grows and identify dominant operations."),
        lesson("Arrays, linked lists, stacks, and queues", "Select a linear structure based on access, insertion, and ordering requirements."),
      ]),
      moduleSeed("Search Trees and Hashing", "Use structured lookup and ordering to solve common retrieval problems.", [
        lesson("Hash maps, sets, and collision behavior", "Reason about key equality and lookup performance using hash-based collections."),
        lesson("Trees, binary search, and traversal", "Apply ordering invariants and traversals to search and summarize hierarchical data."),
      ]),
      moduleSeed("Algorithmic Patterns", "Apply systematic approaches and test edge cases for correctness.", [
        lesson("Sorting and two-pointer techniques", "Choose a sorting approach and use pointer invariants to solve ordered-sequence problems."),
        lesson("Recursion, graph traversal, and complexity checks", "Trace recursive state and breadth/depth-first traversal while checking boundary cases."),
      ]),
    ],
  },
  {
    key: "database-management-systems",
    title: "Database Management System",
    description: "Learn relational modeling, normalization, SQL transactions, indexes, and recovery concepts for dependable data-driven applications.",
    instructor: "marcus.instructor@learnai.demo",
    category: "Database Management",
    difficulty: "intermediate",
    duration: 600,
    thumbnail: "https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=1200&q=80",
    objectives: ["Model data with relational constraints", "Write queries and transactions", "Explain indexes and isolation trade-offs"],
    prerequisites: ["Basic computer literacy", "No prior database administration experience required"],
    reference: "https://www.postgresql.org/docs/current/tutorial.html",
    modules: [
      moduleSeed("Relational Data Modeling", "Translate business entities and relationships into constrained relational schemas.", [
        lesson("Tables, keys, and relationship modeling", "Choose primary and foreign keys that preserve identity and relationships."),
        lesson("Normalization and integrity constraints", "Reduce update anomalies and enforce valid data with database constraints."),
      ]),
      moduleSeed("SQL and Transactions", "Query related data and group changes into reliable operations.", [
        lesson("Joins, grouping, and subqueries", "Combine normalized tables and aggregate records without unintended duplication."),
        lesson("Transactions and isolation levels", "Understand atomicity and how concurrent operations can observe or modify data."),
      ]),
      moduleSeed("Indexes and Recovery", "Balance query performance with write costs and operational safety.", [
        lesson("Indexes, query plans, and selectivity", "Use query plans to identify useful indexes and measure their trade-offs."),
        lesson("Backups, recovery, and database security", "Plan restore checks and limit access through least-privilege roles."),
      ]),
    ],
  },
  {
    key: "operating-systems-fundamentals",
    title: "Operating Systems Fundamentals",
    description: "Explore processes, memory, file systems, synchronization, and system security to understand the environment application software depends on.",
    instructor: "elena.instructor@learnai.demo",
    category: "Computer Science Fundamentals",
    difficulty: "intermediate",
    duration: 540,
    thumbnail: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80",
    objectives: ["Describe process and thread scheduling", "Explain virtual memory and file systems", "Recognize synchronization and permission concerns"],
    prerequisites: ["Basic computer architecture concepts", "Comfort with command-line terminology"],
    reference: "https://pages.cs.wisc.edu/~remzi/OSTEP/",
    modules: [
      moduleSeed("Processes and Scheduling", "Understand how an operating system creates, schedules, and coordinates program execution.", [
        lesson("Processes, threads, and context switching", "Distinguish process resources from thread execution and explain a context switch."),
        lesson("Scheduling policies and concurrency", "Compare scheduling goals and identify race conditions in shared work."),
      ]),
      moduleSeed("Memory and Files", "Explore the abstractions that make physical storage and memory manageable.", [
        lesson("Virtual memory, paging, and address spaces", "Explain address translation and how paging supports isolated process memory."),
        lesson("File systems, directories, and permissions", "Describe how files are organized and how access permissions control operations."),
      ]),
      moduleSeed("Synchronization and Security", "Reason about coordination, failures, and protective boundaries.", [
        lesson("Locks, semaphores, and deadlocks", "Identify mutual exclusion needs and recognize deadlock conditions."),
        lesson("System calls, isolation, and secure defaults", "Trace the boundary between applications and privileged kernel operations."),
      ]),
    ],
  },
  {
    key: "computer-networks",
    title: "Computer Networks",
    description: "Build a practical understanding of network layers, IP addressing, DNS, routing, transport protocols, and secure web communication.",
    instructor: "elena.instructor@learnai.demo",
    category: "Computer Science Fundamentals",
    difficulty: "beginner",
    duration: 540,
    thumbnail: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80",
    objectives: ["Trace data through network layers", "Explain addressing, DNS, and routing", "Compare TCP, UDP, and HTTPS behavior"],
    prerequisites: ["Basic computer and internet familiarity"],
    reference: "https://developer.mozilla.org/en-US/docs/Web/HTTP",
    modules: [
      moduleSeed("Network Models and Addressing", "Map common protocols to the work performed at different network layers.", [
        lesson("Network layers and encapsulation", "Follow application data through transport, network, and link responsibilities."),
        lesson("IP addresses, subnets, and routing", "Understand how addresses and route selection move packets between networks."),
      ]),
      moduleSeed("Transport and Name Resolution", "Explain how applications locate services and exchange data reliably.", [
        lesson("TCP connections, UDP datagrams, and ports", "Compare connection-oriented delivery with datagram transport for application needs."),
        lesson("DNS lookup and client-server communication", "Trace name resolution and relate hostnames to destination addresses."),
      ]),
      moduleSeed("Web Protocols and Security", "Inspect real web exchanges and identify protections at the transport and application layers.", [
        lesson("HTTP methods, headers, and status codes", "Read request and response metadata to diagnose common web service behavior."),
        lesson("TLS, certificates, and secure network practices", "Explain certificate validation and avoid exposing credentials over insecure channels."),
      ]),
    ],
  },
  {
    key: "sql-mongodb-masterclass",
    title: "SQL and MongoDB Masterclass",
    description: "Compare relational and document data models, write practical SQL and MongoDB queries, and choose indexes and consistency strategies for an application.",
    instructor: "marcus.instructor@learnai.demo",
    category: "Database Management",
    difficulty: "intermediate",
    duration: 660,
    thumbnail: "https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=1200&q=80",
    objectives: ["Query data in SQL and MongoDB", "Design schemas around access patterns", "Use indexes and transactions appropriately"],
    prerequisites: ["Basic programming or spreadsheet experience", "No database administration experience required"],
    reference: "https://www.mongodb.com/docs/manual/",
    modules: [
      moduleSeed("Relational Query Foundations", "Use SQL to retrieve and update structured data with predictable relationships.", [
        lesson("Filtering, sorting, joins, and aggregates", "Compose queries that return accurate results across related tables."),
        lesson("Constraints, normalization, and transactions", "Protect relational consistency and group related modifications atomically."),
      ]),
      moduleSeed("MongoDB Documents and Queries", "Model document data and query nested structures with deliberate schemas.", [
        lesson("Documents, collections, and embedded data", "Choose embedding or references based on ownership and query patterns."),
        lesson("Filters, projections, and aggregation pipelines", "Select only required fields and transform documents through explicit pipeline stages."),
      ]),
      moduleSeed("Indexes and Model Selection", "Compare database options using performance, consistency, and operational requirements.", [
        lesson("Index design and query explain plans", "Measure query plans and create indexes that serve real access patterns."),
        lesson("SQL or document database: a decision framework", "Compare relationship complexity, transaction needs, and evolving data shapes."),
      ]),
    ],
  },
  {
    key: "devops-ci-cd-cloud",
    title: "DevOps, CI/CD and Cloud Fundamentals",
    description: "Learn how teams automate builds and deployments, package applications, observe services, and operate cloud workloads with safer change practices.",
    instructor: "elena.instructor@learnai.demo",
    category: "DevOps",
    difficulty: "intermediate",
    duration: 600,
    thumbnail: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80",
    objectives: ["Explain continuous integration and delivery", "Package services with containers", "Use monitoring and rollback strategies"],
    prerequisites: ["Basic command-line and Git experience", "A simple application to build and deploy"],
    reference: "https://docs.docker.com/get-started/",
    modules: [
      moduleSeed("Delivery Pipelines", "Automate repeatable checks and make software changes traceable.", [
        lesson("Version control and continuous integration", "Connect commits to reproducible builds and automated quality checks."),
        lesson("Pipeline stages, artifacts, and secrets", "Separate build and deployment concerns while keeping credentials out of logs and source."),
      ]),
      moduleSeed("Containers and Cloud Runtime", "Package an application with its dependencies and understand common runtime resources.", [
        lesson("Container images, layers, and runtime configuration", "Build small images and configure environment-specific values safely."),
        lesson("Cloud compute, storage, and networking basics", "Map application needs to compute, persistent storage, and network access."),
      ]),
      moduleSeed("Operations and Reliability", "Detect service issues and deliver changes with recovery in mind.", [
        lesson("Logs, metrics, health checks, and alerts", "Choose useful signals and connect alerts to actionable failure conditions."),
        lesson("Deployment strategies, rollback, and incident review", "Reduce deployment risk with gradual releases and documented recovery steps."),
      ]),
    ],
  },
];

export function createLessonContent({ course, module, title, description }) {
  return [
    `## Lesson: ${title}`,
    "",
    description,
    "",
    `## Course context`,
    `This lesson is part of ${module.title} in ${course.title}. ${module.description}`,
    "",
    "## Guided practice",
    `Create or analyze a small example that demonstrates ${title.toLowerCase()}. Explain the design choice, test one normal case and one edge case, and record what the result teaches about the topic.`,
    "",
    "## Further reading",
    `Use the official reference documentation: ${course.reference}`,
  ].join("\n");
}
