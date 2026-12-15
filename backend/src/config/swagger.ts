import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Studio Cukur API',
            version: '1.0.0',
            description: 'Dokumentasi endpoint backend Studio Cukur (API v1).',
        },
        components: {
            securitySchemes: {
                bearerAuth: { type: 'apiKey', in: 'cookie', name: 'rsi_session', description: 'Cookie sesi, terpasang otomatis setelah login' },
            },
        },
    },
    apis: ['./src/routes/*.ts', './src/app.ts'],
};

export default swaggerJsdoc(options);