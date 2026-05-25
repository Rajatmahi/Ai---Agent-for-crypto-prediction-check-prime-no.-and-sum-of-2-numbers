import 'dotenv/config';
import readlineSync from 'readline-sync';
import { CohereClient } from 'cohere-ai';

const cohere = new CohereClient({
    token: process.env.COHERE_API_KEY
});

// ==========================
// API KEY CHECK
// ==========================

if (!process.env.COHERE_API_KEY) {

    console.log('❌ API KEY NOT FOUND');
    process.exit(1);
}

// ==========================
// COHERE SETUP
// ==========================



const History = [];

// ==========================
// TOOLS
// ==========================

function sum({ num1, num2 }) {

    return num1 + num2;
}

function prime({ num }) {

    if (num <= 1) return false;

    for (let i = 2; i <= Math.sqrt(num); i++) {

        if (num % i === 0) {

            return false;
        }
    }

    return true;
}

async function getCryptoPrice({ coin }) {

    try {

        const response = await fetch(
            `https://api.coingecko.com/api/v3/simple/price?ids=${coin.toLowerCase()}&vs_currencies=usd`
        );

        const data = await response.json();

        if (!data[coin.toLowerCase()]) {

            return 'Crypto not found';
        }

        return `$${data[coin.toLowerCase()].usd}`;

    } catch (error) {

        return 'Error fetching crypto price';
    }
}

// ==========================
// AVAILABLE TOOLS
// ==========================

const availableTools = {

    sum,
    prime,
    getCryptoPrice
};

// ==========================
// AGENT
// ==========================

async function runAgent(userProblem) {

    try {

        // limit history
        if (History.length > 20) {

            History.splice(0, 10);
        }

        History.push({
            role: 'USER',
            message: userProblem
        });

        // ==========================
        // SIMPLE TOOL DETECTION
        // ==========================

        let toolUsed = false;

        // SUM TOOL
        if (
            userProblem.includes('sum') ||
            userProblem.includes('add')
        ) {

            const numbers =
                userProblem.match(/\d+/g);

            if (numbers && numbers.length >= 2) {

                const result = sum({

                    num1: Number(numbers[0]),

                    num2: Number(numbers[1])
                });

                console.log(
                    '\n✅ Sum Result:',
                    result
                );

                toolUsed = true;
            }
        }

        // PRIME TOOL
        else if (
            userProblem.includes('prime')
        ) {

            const number =
                userProblem.match(/\d+/);

            if (number) {

                const result = prime({

                    num: Number(number[0])
                });

                console.log(
                    '\n✅ Prime Result:',
                    result
                );

                toolUsed = true;
            }
        }

        // CRYPTO TOOL
        else if (
            userProblem.includes('price') ||
            userProblem.includes('bitcoin') ||
            userProblem.includes('ethereum')
        ) {

            const words =
                userProblem.split(' ');

            const coin =
                words[words.length - 1];

            const result =
                await getCryptoPrice({
                    coin
                });

            console.log(
                '\n💰 Crypto Price:',
                result
            );

            toolUsed = true;
        }

        // ==========================
        // NORMAL AI RESPONSE
        // ==========================

        if (!toolUsed) {

            const response =
                await cohere.chat({

                    model: 'command-r-plus',

                    message: userProblem
                });

            console.log(
                '\n🤖 AI Response:\n'
            );

            console.log(response.text);

            History.push({

                role: 'CHATBOT',

                message: response.text
            });
        }

    } catch (error) {

        console.log('\n❌ ERROR:\n');

        console.log(error.message);
    }
}

// ==========================
// MAIN
// ==========================

async function main() {

    while (true) {

        const userProblem =
            readlineSync.question(
                '\nAsk Me Anything: '
            );

        if (
            userProblem.toLowerCase() ===
            'exit'
        ) {

            console.log('\n👋 Goodbye');

            process.exit(0);
        }

        await runAgent(userProblem);

        // avoid rate limits
        await new Promise(resolve =>
            setTimeout(resolve, 1000)
        );
    }
}

main();