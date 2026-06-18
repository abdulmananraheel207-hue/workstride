// config.js — update values before start
module.exports = {
    PORT: process.env.PORT || 5000,
    NODE_ENV: process.env.NODE_ENV || 'development',
    CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3000',
    DB_HOST: process.env.DB_HOST || 'localhost',
    DB_USER: process.env.DB_USER || 'root',
    DB_PASSWORD: process.env.DB_PASSWORD || 'password1144',
    DB_DATABASE: process.env.DB_DATABASE || 'workstride_company',
    JWT_SECRET: process.env.JWT_SECRET || '5bF$s#Jk8@Lp2!hfi(^%#hneney%$jcbh*^yrivbyT&c9gA6',
    EMAIL_USER: process.env.EMAIL_USER || 'workstride7@gmail.com',
    EMAIL_PASS: process.env.EMAIL_PASS || 'znqn kpqt tmvn bwjl',
    EMAIL_FROM: process.env.EMAIL_FROM || 'Workstride <workstride7@gmail.com>'
};
