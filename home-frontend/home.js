class HomeApp {
    constructor() {
        this.API_URL = 'http://localhost:8080/api';
        this.appContainer = document.getElementById('app');
        this.init();
    }

    async init() {
        
        const accessToken = localStorage.getItem('accessToken');
        //test
        const response = await fetch('http://localhost:8080/api/test', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();
        console.log(data);


        await this.checkAuth();

        const token = localStorage.getItem('accessToken');
        if (token && this.isTokenExpiring(token)) {
            console.log('Access token истекает, обновляем при загрузке...');
            try {
                await this.refreshToken();
                console.log('Получен новый access token:', localStorage.getItem('accessToken'));
            } catch (err) {
                console.error('Ошибка обновления токена при загрузке:', err.message);
                this.redirectToLogin();
                return;
            }
        }

        this.render();
        this.attachEvents();
        this.startAutoRefresh();
    }

    startAutoRefresh() {
        setInterval(async () => {
            const token = localStorage.getItem('accessToken');
            if (token && this.isTokenExpiring(token)) {
                try {
                    await this.refreshToken();
                    console.log('Получен новый access token:', localStorage.getItem('accessToken'));
                } catch (err) {
                    console.error('Ошибка автообновления токена:', err.message);
                }
            }
        }, 30 * 1000); 
    }

    isTokenExpiring(token) {
        if (!token) return true;
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            const now = Date.now() / 1000;
            const buffer = 20; 
            return payload.exp - now < buffer;
        } catch {
            return true;
        }
    }

    async checkAuth() {
        const token = localStorage.getItem('accessToken');
        const email = localStorage.getItem('userEmail');
        
        if (!token || !email) {
            console.log('No token or email found, redirecting to login');
            this.redirectToLogin();
            return;
        }
        
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
            const isValidJWT = this.isValidJWT(refreshToken);
            console.log('Refresh token is valid JWT:', isValidJWT);
            if (!isValidJWT) {
                console.error('Refresh token is not a valid JWT format');
            }
        }
    }

    isValidJWT(token) {
        if (!token || typeof token !== 'string') return false;
        const parts = token.split('.');
        return parts.length === 3;
    }

    async refreshToken() {
        try {
            const refreshToken = localStorage.getItem('refreshToken');
            if (!refreshToken) {
                throw new Error('No refresh token available');
            }

            if (!this.isValidJWT(refreshToken)) {
                console.error('Refresh token has invalid JWT format. Full token:', refreshToken);
                throw new Error('Refresh token has invalid JWT format');
            }

            const requestBody = JSON.stringify({
                refreshToken: refreshToken
            });

            const response = await fetch(`${this.API_URL}/refresh`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: requestBody
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error('Refresh error response:', errorText);

                if (response.status === 403 || response.status === 401) {
                    throw new Error('Refresh token invalid or expired: ' + errorText);
                }
                throw new Error(`Refresh failed: ${response.status} - ${errorText}`);
            }

            const jwtAuthDto = await response.json();

            if (jwtAuthDto && jwtAuthDto.token) {

                if (!this.isValidJWT(jwtAuthDto.token)) {
                    console.error('New access token has invalid format:', jwtAuthDto.token);
                    throw new Error('New access token has invalid JWT format');
                }
                if (!this.isValidJWT(jwtAuthDto.refreshToken)) {
                    console.error('New refresh token has invalid format:', jwtAuthDto.refreshToken);
                    throw new Error('New refresh token has invalid JWT format');
                }

                localStorage.setItem('accessToken', jwtAuthDto.token);
                localStorage.setItem('refreshToken', jwtAuthDto.refreshToken);
                return true;
            } else {
                throw new Error('Invalid response format from server');
            }

        } catch (error) {
            console.error('Token refresh error:', error.message);
            throw error;
        }
    }

    async makeAuthenticatedRequest(url, options = {}) {
        let token = localStorage.getItem('accessToken');

        if (token && this.isTokenExpiring(token)) {
            console.log('Access token скоро истекает, обновляем...');
            await this.refreshToken();
            token = localStorage.getItem('accessToken');
        }

        const defaultOptions = {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                ...options.headers
            }
        };

        const mergedOptions = { ...options, ...defaultOptions };

        try {
            const response = await fetch(url, mergedOptions);
            return response;
        } catch (error) {
            console.error('Request failed:', error);
            throw error;
        }
    }

    redirectToLogin() {
        console.log('Redirecting to login page...');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('userEmail');
        window.location.href = 'http://127.0.0.1:5500/auth-frontend/auth.html';
    }

    render() {
        const userEmail = localStorage.getItem('userEmail');
        
        this.appContainer.innerHTML = `
            <header class="header">
                <nav class="nav">
                    <div class="logo">
                        <div class="paw-icon">💻</div>
                        <h1>Loran Digital Shop</h1>
                    </div>
                    <div class="nav-links">
                        <a href="#" class="nav-link">Главная</a>
                        <a href="#" class="nav-link">Услуги</a>
                        <a href="#" class="nav-link">Контакты</a>
                        <button class="logout-btn" id="logoutBtn">Выйти</button>
                    </div>
                </nav>
            </header>

            <main class="main">
                <section class="hero">
                    <h2>Добро пожаловать в мир цифровых технологий</h2>
                    <p>Ваш надежный партнер в мире цифровых решений и инноваций</p>
                </section>

                <section class="user-info">
                    <h3 class="welcome-text">Добро пожаловать, <span class="user-email">${userEmail}</span>!</h3>
                    <p>Рады видеть вас в нашем цифровом пространстве</p>
                </section>

                <div class="stats-container">
                    <div class="stat-item">
                        <span class="stat-number">5000+</span>
                        <span class="stat-label">Довольных клиентов</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number">120+</span>
                        <span class="stat-label">Цифровых продуктов</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number">98%</span>
                        <span class="stat-label">Положительных отзывов</span>
                    </div>
                </div>

                <section class="info-section">
                    <h3>О нашем сервисе</h3>
                    <p>Loran Digital Shop - это современная платформа для приобретения цифровых товаров и услуг. Мы предлагаем широкий выбор цифровых решений для вашего бизнеса и личного использования.</p>
                    
                    <div class="info-grid">
                        <div class="info-card">
                            <div class="info-icon"><i class="fas fa-lock"></i></div>
                            <h4>Безопасность</h4>
                            <p>Все транзакции защищены современными методами шифрования</p>
                        </div>
                        <div class="info-card">
                            <div class="info-icon"><i class="fas fa-shipping-fast"></i></div>
                            <h4>Мгновенная доставка</h4>
                            <p>Получите ваш цифровой товар сразу после оплаты</p>
                        </div>
                        <div class="info-card">
                            <div class="info-icon"><i class="fas fa-headset"></i></div>
                            <h4>Поддержка 24/7</h4>
                            <p>Наша команда поддержки всегда готова помочь вам</p>
                        </div>
                    </div>
                </section>

                <section class="features">
                    <div class="feature">
                        <h4>Широкий ассортимент</h4>
                        <p>От цифровых книг до премиум-шаблонов</p>
                    </div>
                    <div class="feature">
                        <h4>Доступные цены</h4>
                        <p>Конкурентные цены и регулярные акции</p>
                    </div>
                    <div class="feature">
                        <h4>Простота использования</h4>
                        <p>Интуитивный интерфейс для удобного shopping experience</p>
                    </div>
                </section>
            </main>

            <footer class="footer">
                <p>© 2024 Loran Digital Shop. Все права защищены.</p>
            </footer>

            <button class="floating-btn" id="scrollToTop">
                <i class="fas fa-arrow-up"></i>
            </button>
        `;
    }

    attachEvents() {
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.logout();
            });
        }

        const scrollToTopBtn = document.getElementById('scrollToTop');
        if (scrollToTopBtn) {
            scrollToTopBtn.addEventListener('click', () => {
                window.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                });
            });

            window.addEventListener('scroll', () => {
                if (window.pageYOffset > 300) {
                    scrollToTopBtn.style.display = 'flex';
                } else {
                    scrollToTopBtn.style.display = 'none';
                }
            });
        }

        // Анимация счетчиков
        this.animateStats();
    }

    animateStats() {
        const statNumbers = document.querySelectorAll('.stat-number');
        const values = [5000, 120, 98];
        const durations = [2000, 1500, 1000];
        
        statNumbers.forEach((stat, index) => {
            const endValue = values[index];
            const duration = durations[index];
            let startValue = 0;
            const increment = endValue / (duration / 16);
            
            const timer = setInterval(() => {
                startValue += increment;
                if (startValue >= endValue) {
                    stat.textContent = index === 2 ? endValue + '%' : endValue + '+';
                    clearInterval(timer);
                } else {
                    stat.textContent = Math.floor(startValue) + (index === 2 ? '%' : '+');
                }
            }, 16);
        });
    }

    validateTokens() {
        const accessToken = localStorage.getItem('accessToken');
        const refreshToken = localStorage.getItem('refreshToken');
        
        const isAccessValid = this.isValidJWT(accessToken);
        const isRefreshValid = this.isValidJWT(refreshToken);
        
        alert(`
Проверка токенов:
Access Token: ${isAccessValid ? '✅ Валидный JWT' : '❌ Невалидный JWT'}
Refresh Token: ${isRefreshValid ? '✅ Валидный JWT' : '❌ Невалидный JWT'}

Access Token: ${accessToken ? accessToken.substring(0, 50) + '...' : 'Отсутствует'}
Refresh Token: ${refreshToken ? refreshToken.substring(0, 50) + '...' : 'Отсутствует'}
        `);
    }

    async manualRefreshToken() {
        try {
            console.log('Manual refresh started...');
            
            const refreshToken = localStorage.getItem('refreshToken');
            if (!this.isValidJWT(refreshToken)) {
                alert('Refresh token имеет невалидный формат JWT');
                return;
            }
            
            const result = await this.refreshToken();
            if (result) {
                alert('Токен успешно обновлен!');
                this.showDebugInfo();
            }
        } catch (error) {
            alert('Ошибка обновления токена: ' + error.message);
            console.error('Manual refresh error details:', error);
        }
    }

    showDebugInfo() {
        const token = localStorage.getItem('accessToken');
        const refreshToken = localStorage.getItem('refreshToken');
        const email = localStorage.getItem('userEmail');
        
        let tokenInfo = 'Не удалось распарсить токен';
        let tokenPayload = null;
        
        if (token && this.isValidJWT(token)) {
            try {
                const payloadBase64 = token.split('.')[1];
                const payload = JSON.parse(atob(payloadBase64));
                tokenPayload = payload;
                const expDate = new Date(payload.exp * 1000);
                tokenInfo = `Expires: ${expDate.toLocaleString()} (${expDate.toISOString()})`;
            } catch (e) {
                tokenInfo = 'Error parsing token: ' + e.message;
            }
        }

        alert(`
Debug Information:
Email: ${email || 'Missing'}
Access Token: ${token ? '✅ Present (' + token.length + ' chars)' : '❌ Missing'}
Access Token Valid: ${this.isValidJWT(token) ? '✅ Yes' : '❌ No'}
Refresh Token: ${refreshToken ? '✅ Present (' + refreshToken.length + ' chars)' : '❌ Missing'}
Refresh Token Valid: ${this.isValidJWT(refreshToken) ? '✅ Yes' : '❌ No'}
Token Info: ${tokenInfo}
        `);
    }

    async testAuthenticatedRequest() {
        try {
            const response = await this.makeAuthenticatedRequest(`${this.API_URL}/user/profile`);
            
            if (response.ok) {
                const data = await response.json();
                alert('Запрос выполнен успешно! Данные: ' + JSON.stringify(data));
            } else {
                const errorText = await response.text();
                alert('Ошибка запроса: ' + response.status + ' - ' + errorText);
            }
        } catch (error) {
            alert('Ошибка: ' + error.message);
        }
    }

    async logout() {
        try {
            await fetch(`${this.API_URL}/logout`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
                    'Content-Type': 'application/json'
                }
            });
        } catch (error) {
            console.error('Logout request failed:', error);
        } finally {
            this.redirectToLogin();
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    
    const token = localStorage.getItem('accessToken');
    const email = localStorage.getItem('userEmail');
    const refreshToken = localStorage.getItem('refreshToken');
    
    console.log('Storage check:', {
        accessToken: token ? 'Present' : 'Missing',
    });
    
    if (!token || !email) {
        console.warn('Missing token or email, redirecting to login');
        window.location.href = 'http://127.0.0.1:5500/registration-frontend/registration.html';
        return;
    }
    
    new HomeApp();
});