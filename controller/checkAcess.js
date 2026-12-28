const Profile_permission = require('../model/Profile_permission');
const { DecryptToken } = require("../constant/decodeToken");

// requiredAction permite exigir uma ação diferente da deduzida pelo método HTTP
function checkAcess(section, requiredAction) {
    return async (req, res, next) => {
        try {
            function action() {
                if (requiredAction) return requiredAction

                switch (req.method) {
                    case 'GET':
                        return 'Ler';
                    case 'POST':
                        return 'Adicionar';
                    case 'PUT':
                        return 'Atualizar';
                    case 'DELETE':
                        return 'Deletar';
                    default:
                        return 'Unsupported method'
                }
            }

            const profileId = DecryptToken(req).idProfile;
            const permissions = await Profile_permission.select(profileId, action(), section);

            if (!permissions || permissions.allow !== true) {
                throw new Error('Usuário sem permissão')
            }
            next();
        } catch (error) {
            res.status(403).json({ errorMessage: error.message });
        }
    }
};

module.exports = { checkAcess };
