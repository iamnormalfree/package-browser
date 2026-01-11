import { readFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { MessageClassificationService } from '../src/services/MessageClassificationService.js';
const serviceProto = MessageClassificationService.prototype;
if (serviceProto.convertPatternToRegex) {
    const originalConvert = serviceProto.convertPatternToRegex.bind(MessageClassificationService.prototype);
    serviceProto.convertPatternToRegex = function patchedConvert(pattern) {
        const sanitized = pattern.replace(/\+/g, '\\+');
        return originalConvert(sanitized);
    };
}
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..', '..');
const examplesPath = path.join(projectRoot, 'public', 'config', 'messageExamples.json');
const messageTypeMatchers = [
    { pattern: /rate[_-\s]?sheet/i, type: 'rate_sheet' },
    { pattern: /promo|campaign/i, type: 'promotional' },
    { pattern: /quick[_-\s]?update/i, type: 'quick_update' },
    { pattern: /policy|notice/i, type: 'quick_update' },
];
function inferTypeFromMessageType(messageType) {
    for (const matcher of messageTypeMatchers) {
        if (matcher.pattern.test(messageType)) {
            return matcher.type;
        }
    }
    return 'rate_sheet';
}
function normalizeParser(parser) {
    switch (parser) {
        case 'rule_based':
        case 'llm_required':
        case 'promotional_parser':
        case 'hybrid':
            return parser;
        default:
            return 'rule_based';
    }
}
function simpleKeywordHeuristic(message) {
    const text = message.toLowerCase();
    const hasRateLine = /y\d/.test(text) || /\d\s*years?/.test(text) || /\d+\.\d+%/.test(text);
    const hasSoraOrFixed = text.includes('sora') || text.includes('fixed') || text.includes('floating');
    const hasPromo = /(promo|campaign|voucher|legal subsidy|cash gift|special|🔥|🎁|🎉|🎊)/.test(text);
    const hasUrgentPromo = /(limited time|ends|deadline|only until|exclusive)/.test(text);
    const hasPolicyTone = /(policy|update|revision|changes effective|effective from)/.test(text);
    const hasGreeting = /(hi|hello|morning|afternoon|evening)/.test(text);
    if (hasRateLine && hasSoraOrFixed) {
        if (hasPromo || hasUrgentPromo) {
            return { type: 'rate_sheet', parser: 'hybrid' };
        }
        return { type: 'rate_sheet', parser: 'rule_based' };
    }
    if (hasPromo || hasUrgentPromo) {
        return { type: 'promotional', parser: 'promotional_parser' };
    }
    if (hasPolicyTone || (!hasRateLine && hasGreeting)) {
        return { type: 'quick_update', parser: 'llm_required' };
    }
    return hasRateLine
        ? { type: 'rate_sheet', parser: 'rule_based' }
        : { type: 'quick_update', parser: 'llm_required' };
}
async function loadExamples() {
    const raw = await readFile(examplesPath, 'utf8');
    const parsed = JSON.parse(raw);
    const records = [];
    for (const [bank, bankData] of Object.entries(parsed.banks)) {
        for (const example of bankData.examples) {
            const expectedType = inferTypeFromMessageType(example.messageType || '');
            const expectedParser = normalizeParser(example.expectedResults?.parsingStrategy);
            records.push({
                bank,
                id: example.id,
                message: example.rawMessage,
                expectedType,
                expectedParser,
            });
        }
    }
    return records;
}
async function createMessageClassifier() {
    if (typeof globalThis.fetch !== 'function') {
        throw new Error('Global fetch is not available. Please run with Node.js 18 or newer.');
    }
    const ResponseCtor = globalThis.Response;
    if (!ResponseCtor) {
        throw new Error('Global Response constructor not available. Node.js 18+ required.');
    }
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (input, init) => {
        const url = typeof input === 'string' ? input : input?.toString?.() ?? '';
        if (url.endsWith('/config/messageExamples.json')) {
            const data = await readFile(examplesPath, 'utf8');
            return new ResponseCtor(data, {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            });
        }
        return originalFetch(input, init);
    };
    const service = new MessageClassificationService();
    await service.initialize();
    globalThis.fetch = originalFetch;
    return service;
}
function evaluateStrategies(examples, strategies) {
    return strategies.map(strategy => {
        const metrics = {
            strategy: strategy.name,
            total: examples.length,
            correctType: 0,
            correctParser: 0,
            bothCorrect: 0,
        };
        for (const example of examples) {
            const prediction = strategy.classify(example);
            if (prediction.type === example.expectedType) {
                metrics.correctType += 1;
            }
            if (parsersMatch(prediction.parser, example.expectedParser)) {
                metrics.correctParser += 1;
            }
            if (prediction.type === example.expectedType && parsersMatch(prediction.parser, example.expectedParser)) {
                metrics.bothCorrect += 1;
            }
        }
        return metrics;
    });
}
function formatPercentage(value, total) {
    if (total === 0)
        return '0.0%';
    return `${((value / total) * 100).toFixed(1)}%`;
}
function printResults(metrics) {
    console.log('\nClassifier vs. Baseline Comparison');
    console.log('=================================');
    console.log('Strategy                 | Type Acc | Parser Acc | Both Correct');
    console.log('-------------------------|----------|------------|--------------');
    for (const result of metrics) {
        const typeAcc = formatPercentage(result.correctType, result.total);
        const parserAcc = formatPercentage(result.correctParser, result.total);
        const bothAcc = formatPercentage(result.bothCorrect, result.total);
        console.log(`${result.strategy.padEnd(25)}| ${typeAcc.padStart(7)} | ${parserAcc.padStart(10)} | ${bothAcc.padStart(12)}`);
    }
    console.log('');
}
function parsersMatch(predicted, expected) {
    const normalize = (value) => {
        if (value === 'promotional_parser')
            return 'llm_required';
        return value;
    };
    return normalize(predicted) === normalize(expected);
}
function collectMismatches(examples, classify) {
    const mismatches = [];
    for (const example of examples) {
        const prediction = classify(example);
        const typeMatch = prediction.type === example.expectedType;
        const parserMatch = parsersMatch(prediction.parser, example.expectedParser);
        if (!typeMatch || !parserMatch) {
            mismatches.push({
                id: example.id,
                bank: example.bank,
                expectedType: example.expectedType,
                predictedType: prediction.type,
                expectedParser: example.expectedParser,
                predictedParser: prediction.parser,
            });
        }
    }
    return mismatches;
}
async function main() {
    const examples = await loadExamples();
    if (examples.length === 0) {
        console.error('No examples found in messageExamples.json');
        process.exit(1);
    }
    const service = await createMessageClassifier();
    const strategies = [
        {
            name: 'message-classifier',
            classify: (example) => {
                const result = service.classifyMessage(example.message, example.bank);
                return {
                    type: result.primaryType,
                    parser: result.suggestedParser,
                };
            },
        },
        {
            name: 'keyword-baseline',
            classify: (example) => simpleKeywordHeuristic(example.message),
        },
        {
            name: 'always-rule-based',
            classify: () => ({ type: 'rate_sheet', parser: 'rule_based' }),
        },
    ];
    const metrics = evaluateStrategies(examples, strategies);
    printResults(metrics);
    const classifierStrategy = strategies[0];
    const mismatches = collectMismatches(examples, classifierStrategy.classify);
    console.log('Message classifier mismatches:', mismatches.length);
    for (const mismatch of mismatches.slice(0, 10)) {
        console.log(` - ${mismatch.bank} ${mismatch.id}: expected {${mismatch.expectedType}, ${mismatch.expectedParser}} ` +
            `but got {${mismatch.predictedType}, ${mismatch.predictedParser}}`);
    }
}
main().catch(error => {
    console.error('Classifier audit failed:', error);
    process.exit(1);
});
