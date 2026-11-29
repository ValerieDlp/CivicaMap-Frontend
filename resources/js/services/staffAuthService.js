import { apiClient } from '../bootstrap.js';
import { STAFF_LOGIN_ROUTE, SessionService } from './sessionService.js';

export const StaffAuthService = {
    async login(correo, password) {
        const response = await apiClient.post('/staff/login', { correo, password });
        const data = response.data?.data;

        if (!data?.token || data?.usuario?.area !== 'personal') {
            throw new Error('La respuesta de la API no corresponde a una cuenta de personal.');
        }

        SessionService.save(data);
        return data.usuario;
    },

    async profile() {
        const response = await apiClient.get('/staff/perfil', { skipAuthHandler: true });
        const usuario = response.data?.data;
        if (usuario?.area !== 'personal') {
            throw new Error('La respuesta de la API no corresponde a una cuenta de personal.');
        }

        SessionService.updateUser(usuario);
        return usuario;
    },

    async logout() {
        let revoked = true;

        try {
            await apiClient.post('/staff/logout', null, { skipAuthHandler: true });
        } catch (error) {
            revoked = error.response?.status === 401;
        }

        SessionService.clear();
        SessionService.setFlash(
            revoked
                ? 'Sesión de personal cerrada correctamente.'
                : 'Se cerró la sesión en este navegador, pero no se pudo confirmar la revocación del token en el servidor.',
            revoked ? 'success' : 'warning'
        );
        SessionService.redirect(STAFF_LOGIN_ROUTE);
        return { revoked };
    },
};
