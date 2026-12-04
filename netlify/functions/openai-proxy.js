const axios = require('axios');


const makeOpenAIRequest = async (
    prompt,
    type = "score",
    retries = 2
) => {

    const isReport = type === "report";

    try {

        const requestBody = {
            model: "gpt-6.1-sol",

            messages: [
                {
                    role: "system",
                    content: isReport
                        ? "You are a work ethic and productivity principles analyst. Provide structured markdown feedback using UK English."
                        : "You are a strict JSON scoring engine. ONLY return valid JSON."
                },
                {
                    role: "user",
                    content: prompt
                }
            ],

            reasoning_effort: "medium",

            max_completion_tokens: isReport ? 2000 : 1000
        };

        // Force valid JSON responses for scoring
        if (!isReport) {
            requestBody.response_format = {
                type: "json_object"
            };
        }

        const response = await axios.post(
            "https://api.openai.com/v1/chat/completions",
            requestBody,
            {
                headers: {
                    Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
                    "Content-Type": "application/json"
                },
                timeout: isReport ? 60000 : 45000
            }
        );

        return response.data.choices[0]?.message?.content;

    } catch (error) {

        console.error("OpenAI API Error:", {
            message: error.message,
            status: error.response?.status,
            response: error.response?.data
        });

        // Retry temporary failures
        if (
            retries > 0 &&
            (
                error.code === "ECONNABORTED" ||
                error.response?.status === 429 ||
                error.response?.status >= 500
            )
        ) {
            console.log(`Retrying request... (${retries} retries left)`);

            await new Promise(resolve => setTimeout(resolve, 1000));

            return makeOpenAIRequest(
                prompt,
                type,
                retries - 1
            );
        }

        throw error;
    }
};
