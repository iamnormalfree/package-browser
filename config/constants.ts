/**
 * Constants for AI Parser Configuration and Processing
 * Extracted from AIParser.ts to improve maintainability and clarity
 */

// Text Processing Constants
export const TEXT_PROCESSING = {
  MAX_LENGTH: 5000,
  TRUNCATION_SUFFIX: '...[truncated]',
  LOG_PREVIEW_LENGTH: 200,
  DEBUG_PREVIEW_LENGTH: 100,
  EMERGENCY_PREVIEW_LENGTH: 300,
  ERROR_PREVIEW_LENGTH: 500,
} as const;

// LLM Configuration Constants
export const LLM_CONFIG = {
  DEFAULT_TEMPERATURE: 0.1,
  DEFAULT_MAX_TOKENS: 2000,
  CHOICE_INDEX: 0,
  JSON_INDENT: 2,
} as const;

// Confidence Score Constants
export const CONFIDENCE_SCORES = {
  HIGH: 0.95,           // User-selected bank confidence
  RULE_BASED: 0.9,      // Rule-based parsing confidence  
  MEDIUM: 0.8,          // Standard LLM parsing confidence
  MOCK_PRIMARY: 0.9,    // Primary mock package confidence
  MOCK_SECONDARY: 0.75, // Secondary mock package confidence
  EMERGENCY_LOW: 0.6,   // Emergency extraction confidence
} as const;

// Mock Data Constants
export const MOCK_TIMING = {
  MIN_DELAY: 500,       // Minimum mock delay in ms
  MAX_DELAY: 1000,      // Maximum additional delay in ms
} as const;

// Chrome Storage Keys
export const STORAGE_KEYS = {
  LLM_PROVIDER: 'llmProvider',
  LLM_API_KEY: 'llmApiKey', 
  LLM_ENDPOINT: 'llmEndpoint',
  LLM_MODEL: 'llmModel',
  LAST_RAW_RESPONSE: 'lastRawResponse',
  LAST_PARSE_ERROR: 'lastParseError',
} as const;

// API Endpoints
export const API_ENDPOINTS = {
  OPENAI_CHAT: 'https://api.openai.com/v1/chat/completions',
  HUGGINGFACE_INFERENCE: 'https://api-inference.huggingface.co/models/',
} as const;

// Default Models
export const DEFAULT_MODELS = {
  OPENAI: 'gpt-4',
  HUGGINGFACE: 'microsoft/DialoGPT-large',
} as const;

// HTTP Constants
export const HTTP = {
  METHOD_POST: 'POST',
  CONTENT_TYPE_JSON: 'application/json',
  BEARER_PREFIX: 'Bearer ',
} as const;

// JSON Processing Constants
export const JSON_PROCESSING = {
  BRACE_OPEN: '{',
  BRACE_CLOSE: '}',
  BRACKET_OPEN: '[',
  BRACKET_CLOSE: ']',
  INITIAL_BRACE_COUNT: 0,
  NOT_FOUND: -1,
  COMMA_TERMINATOR: ',',
} as const;

// Regex Patterns (as strings to avoid escaping issues)
export const REGEX_PATTERNS = {
  WHITESPACE_COLLAPSE: '[ \\t\\f\\v\\r]+',
  BLANK_LINES: '\\n\\s*\\n',
  JSON_MARKDOWN: '```json\\n?',
  MARKDOWN_END: '```\\n?',
  MARKDOWN_HEADERS: '^\\s*#+.*$',
  BULLET_POINTS: '^\\s*\\*.*$',
  TRAILING_COMMAS: ',(\\s*[}\\]])',
  OBJECT_SEPARATION: '}(\\s*){',
  ARRAY_SEPARATION: '](\\s*)\\[',
  SINGLE_QUOTES: "'",
  DOUBLE_QUOTES: '"',
  BLOCK_COMMENTS: '\\/\\*[\\s\\S]*?\\*\\/',
  LINE_COMMENTS: '\\/\\/.*$',
} as const;

// Field Names for Package Validation
export const PACKAGE_FIELDS = {
  STRING_FIELDS: [
    'bankName', 
    'packageName', 
    'year1InterestType', 
    'year2InterestType',
    'year3InterestType', 
    'year4InterestType', 
    'year5InterestType', 
    'thereafterInterestType', 
    'remarks', 
    'additionalInfo'
  ],
  NUMBER_FIELDS: [
    'lockInPeriod', 
    'minLoanAmount', 
    'year1Interest', 
    'year2Interest',
    'year3Interest', 
    'year4Interest', 
    'year5Interest', 
    'thereafterInterest',
    'refFeeNew', 
    'refFeeRefinance'
  ],
  BOOLEAN_FIELDS: [
    'legalSubsidy'
  ],
} as const;

// Error Messages
export const ERROR_MESSAGES = {
  NO_LLM_CONFIG: 'LLM configuration not available',
  NO_CONFIG_AVAILABLE: 'No config available',
  UNKNOWN_PARSING_ERROR: 'Unknown parsing error',
  CRITICAL_PARSE_ERROR: 'Critical error in parseLLMResponse:',
  UNSUPPORTED_PROVIDER: 'Unsupported LLM provider:',
} as const;

// Log Messages
export const LOG_MESSAGES = {
  NO_LLM_CONFIG: 'AIParser: No LLM config found, using mock mode',
  LLM_PROVIDER: 'LLM Provider:',
  API_KEY_PRESENT: 'API Key present:',
  INITIALIZED_WITH: 'AIParser initialized with',
  INIT_FAILED: 'Failed to initialize AIParser:',
  RULE_BASED_SUCCESS: 'Rule-based parser extracted',
  FALLBACK_TO_MOCK: 'Falling back to mock parsing',
  USING_MOCK: 'Using mock AI parsing for:',
  RAW_LLM_RESPONSE: 'Raw LLM response:',
  CLEANED_RESPONSE: 'Cleaned response:',
  FOUND_JSON_BOUNDS: 'Found JSON bounds:',
  JSON_REGEX_SUCCESS: 'JSON extracted via regex pattern',
  ALL_PARSING_FAILED: 'All JSON parsing attempts failed, trying emergency extraction',
  FAILED_RESPONSE_SAMPLE: 'Failed response sample:',
  PARSED_JSON_SUCCESS: 'Successfully parsed JSON, processing...',
  ATTEMPTING_JSON_PARSE: 'Attempting to parse JSON string of length:',
  JSON_STRING_CONTENT: 'JSON string content:',
  STRATEGY_1: 'Trying strategy 1: Direct JSON parse',
  STRATEGY_1_FAILED: 'Direct JSON parse failed:',
  STRATEGY_2: 'Trying strategy 2: Fixing common issues',
  STRATEGY_2_CONTENT: 'Fixed JSON string for strategy 2:',
  STRATEGY_2_FAILED: 'Fixed JSON parse failed:',
  STRATEGY_3: 'Trying strategy 3: Repairing specific structural issues',
  STRATEGY_3_CONTENT: 'Repaired JSON string for strategy 3:',
  STRATEGY_3_FAILED: 'Repaired JSON parse failed:',
  EMERGENCY_EXTRACTION: 'Attempting to extract packages from broken JSON...',
  EMERGENCY_RAW_RESPONSE: 'Raw response for emergency extraction:',
  FOUND_PACKAGES: 'Found',
  POTENTIAL_PACKAGES: 'potential packages in broken JSON',
  EMERGENCY_COMPLETED: 'Emergency extraction completed:',
  PACKAGES_EXTRACTED: 'packages extracted',
  INVALID_JSON_FORMAT: 'Parsed JSON does not match expected format:',
  TEXT_TRUNCATED: 'Text truncated from',
  TO_CHARS: 'to 5000 characters for performance',
  SKIPPING_LLM: 'package(s), skipping LLM',
  PROCESSED_PACKAGES: 'Processed',
  PACKAGES_FROM_JSON: 'packages from valid JSON',
} as const;

// Mock Package Data
export const MOCK_PACKAGES = {
  PRIMARY: {
    LOCK_IN_PERIOD: 3,
    MIN_LOAN_AMOUNT: 500000,
    YEAR1_INTEREST: 2.5,
    YEAR2_INTEREST: 2.7,
    YEAR3_INTEREST: 2.9,
    THEREAFTER_INTEREST: 3.2,
    REF_FEE_NEW: 0.5,
    REF_FEE_REFINANCE: 0.3,
  },
  SECONDARY: {
    LOCK_IN_PERIOD: 2,
    MIN_LOAN_AMOUNT: 800000,
    YEAR1_INTEREST: 2.3,
    YEAR2_INTEREST: 2.6,
    THEREAFTER_INTEREST: 3.0,
    REF_FEE_NEW: 0.8,
    REF_FEE_REFINANCE: 0.5,
  },
} as const;

// Property Types
export const PROPERTY_TYPES = {
  OWNERSHIP: ['HDB', 'Private'],
  PROPERTY: ['Resale', 'New'],
  LOAN: ['Purchase', 'Refinance'],
  RATE: ['Fixed', 'Floating'],
  RATE_METHOD: ['3M SORA'],
} as const;

// Package Template Strings
export const PACKAGE_TEMPLATES = {
  HOME_LOAN: 'Home Loan Package',
  PRIME_PACKAGE: 'Prime Package',
  PACKAGE_PREFIX: 'Package ',
  THEREAFTER_TYPE: '3M SORA + 1.2%',
  THEREAFTER_TYPE_ALT: '3M SORA + 1.0%',
  FIXED_TYPE: 'Fixed',
  FREE_LEGAL: 'Free legal subsidy for first-time buyers',
  MIN_INCOME: 'Minimum income $10,000/month',
  EMERGENCY_EXTRACTION: 'Extracted from partially malformed response',
  SINGLE_EMERGENCY: 'Single package emergency extraction',
  EMERGENCY_PREFIX: 'Emergency extraction',
  SECONDARY_PACKAGE: 'Secondary package:',
  PREMIUM_OFFERING: 'premium offering',
} as const; 