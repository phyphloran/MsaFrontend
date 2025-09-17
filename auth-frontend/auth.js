class SignInApp {
    constructor() {
        this.API_URL = 'http://localhost:8080/api/sign-in';
        this.appContainer = document.getElementById('app');
        this.init();
    }

    init() {
        this.render();
        this.attachEvents();
    }

    render() {
        this.appContainer.innerHTML = `
            <div class="container">
                <div class="logo">
                    <h1>Loran Shop</h1>
                    <div class="paw-icon">💻</div>
                </div>
                
                <form class="registration-form" id="signInForm">
                    <h2>Вход в аккаунт</h2>
                    
                    <div class="form-group">
                        <label for="email">Электронная почта</label>
                        <input type="email" id="email" name="email" required>
                        <span class="error-message" id="emailError"></span>
                    </div>
                    
                    <div class="form-group">
                        <label for="password">Пароль</label>
                        <input type="password" id="password" name="password" required>
                        <span class="error-message" id="passwordError"></span>
                    </div>
                    
                    <div class="error-message" id="formError" style="display: none; margin-bottom: 15px;"></div>
                    
                    <button type="submit" class="submit-btn" id="submitBtn">Войти</button>
                    
                    <p class="login-link">
                        Ещё нет аккаунта? <a href="/registration-frontend/registration.html">Регистрация</a>
                    </p>
                </form>
            </div>
        `;
    }

    attachEvents() {
        const form = document.getElementById('signInForm');
        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.handleSubmit();
        });

        emailInput.addEventListener('blur', () => this.validateEmail());
        passwordInput.addEventListener('blur', () => this.validatePassword());
        
        emailInput.addEventListener('focus', () => this.clearError('email'));
        passwordInput.addEventListener('focus', () => this.clearError('password'));
        
        emailInput.addEventListener('input', () => this.clearError('form'));
        passwordInput.addEventListener('input', () => this.clearError('form'));
    }

    validateEmail() {
        const emailInput = document.getElementById('email');
        const email = emailInput.value.trim();

        if (!email) {
            this.showError('email', 'Пожалуйста, введите email');
            return false;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            this.showError('email', 'Пожалуйста, введите корректный email');
            return false;
        }

        this.clearError('email');
        return true;
    }

    validatePassword() {
        const passwordInput = document.getElementById('password');
        const password = passwordInput.value;

        if (!password) {
            this.showError('password', 'Пожалуйста, введите пароль');
            return false;
        }

        this.clearError('password');
        return true;
    }

    showError(field, message) {
        const errorElement = document.getElementById(`${field}Error`);
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.style.display = 'block';
        } else {
            console.error(`Element ${field}Error not found`);
        }
    }

    clearError(field) {
        const errorElement = document.getElementById(`${field}Error`);
        if (errorElement) {
            errorElement.textContent = '';
            errorElement.style.display = 'none';
        }
    }

    setLoading(loading) {
        const submitBtn = document.getElementById('submitBtn');
        if (submitBtn) {
            submitBtn.disabled = loading;
            submitBtn.textContent = loading ? 'Вход...' : 'Войти';
        }
    }

    async handleSubmit() {
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;

        this.clearError('form');

        const isEmailValid = this.validateEmail();
        const isPasswordValid = this.validatePassword();

        if (!isEmailValid || !isPasswordValid) {
            return;
        }

        this.setLoading(true);

        try {
            const userData = {
                email: email,
                password: password
            };

            const response = await fetch(this.API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                mode: 'cors',
                credentials: 'omit',
                body: JSON.stringify(userData)
            });

            if (response.status === 403 || response.status === 0) {
                throw new Error('CORS ошибка: Сервер не разрешает запросы с этого домена.');
            }

            if (response.status === 401) {
                throw new Error('Неверный email или пароль');
            }

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(errorText || `Ошибка сервера: ${response.status}`);
            }

            const jwtAuthDto = await response.json();
            
            if (jwtAuthDto && jwtAuthDto.token) {
                localStorage.setItem('accessToken', jwtAuthDto.token);
                localStorage.setItem('refreshToken', jwtAuthDto.refreshToken);
                localStorage.setItem('userEmail', email);
                
                this.showSuccess('Вы успешно вошли в систему!');
                
                setTimeout(() => {
                    window.location.href = window.location.origin + '/home-frontend/home.html';
                }, 2000);
            } else {
                throw new Error('Неверный формат ответа от сервера');
            }

        } catch (error) {
            console.error('Sign in error:', error);
            
            let errorMessage = error.message;
            
            if (error.message.includes('Failed to fetch') || error.message.includes('CORS')) {
                errorMessage = 'Ошибка подключения к серверу. Проверьте настройки CORS на сервере';
            } else if (error.message.includes('NetworkError')) {
                errorMessage = 'Сетевая ошибка. Проверьте подключение к интернету';
            }
            
            this.showError('form', errorMessage);
            
        } finally {
            this.setLoading(false);
        }
    }

    showSuccess(message) {
        const toast = document.createElement('div');
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #48bb78;
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;
        toast.textContent = message;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
}

const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);

document.addEventListener('DOMContentLoaded', () => {
    new SignInApp();
    
    checkServerAvailability();
});

async function checkServerAvailability() {
    try {
        const response = await fetch('http://localhost:8080/api/sign-in', {
            method: 'OPTIONS',
            headers: {
                'Origin': window.location.origin
            }
        });
        
        if (response.status === 403 || response.status === 0) {
            console.warn('CORS warning: Сервер может быть недоступен из-за политики безопасности');
        }
    } catch (error) {
        console.warn('Сервер недоступен или заблокирован CORS политикой');
    }
}