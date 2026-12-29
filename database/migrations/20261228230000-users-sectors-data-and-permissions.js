'use strict';

// Permissão nova de users_sectors -> permissão de usuário que já existia e serve de base
const permissions = [
  { permission: 'Adicionar', basedOn: ['Adicionar', 'Atualizar'] },
  { permission: 'Ler', basedOn: ['Ler'] },
  { permission: 'Atualizar', basedOn: ['Atualizar'] },
  { permission: 'Deletar', basedOn: ['Atualizar'] }
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const { sequelize } = queryInterface;

    // Bancos que usavam a tabela user_sectors (nome antigo no código) mantêm os dados.
    // A tabela antiga não é apagada.
    const [oldTable] = await sequelize.query(
      `SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'user_sectors'`
    );

    if (oldTable.length > 0) {
      await sequelize.query(`
        INSERT INTO users_sectors (idUser, idSector, createdAt, updatedAt)
        SELECT DISTINCT old.idUser, old.idSector, NOW(), NOW()
        FROM user_sectors old
        JOIN Users u ON u.idUser = old.idUser
        JOIN Sectors s ON s.idSector = old.idSector
        WHERE NOT EXISTS (
          SELECT 1 FROM users_sectors us WHERE us.idUser = old.idUser AND us.idSector = old.idSector
        )
      `);
    }

    // Banco novo: as permissões são criadas pela configuração inicial
    const [existing] = await sequelize.query('SELECT idPermission FROM Permissions LIMIT 1');
    if (existing.length === 0) return;

    for (const { permission, basedOn } of permissions) {
      await sequelize.query(`
        INSERT INTO Permissions (permission, section, createdAt, updatedAt)
        SELECT :permission, 'users_sectors', NOW(), NOW() FROM DUAL
        WHERE NOT EXISTS (
          SELECT 1 FROM Permissions WHERE permission = :permission AND section = 'users_sectors'
        )
      `, { replacements: { permission } });

      // Quem já podia ler, cadastrar ou atualizar usuários recebe o acesso equivalente aos setores deles
      await sequelize.query(`
        INSERT INTO Profile_permissions (idProfile, idPermission, allow, createdAt, updatedAt)
        SELECT pr.idProfile, p.idPermission,
          EXISTS (
            SELECT 1 FROM Profile_permissions pp
            JOIN Permissions base ON base.idPermission = pp.idPermission
            WHERE pp.idProfile = pr.idProfile AND pp.allow = 1
              AND base.section = 'user' AND base.permission IN (:basedOn)
          ),
          NOW(), NOW()
        FROM Profiles pr
        JOIN Permissions p ON p.section = 'users_sectors' AND p.permission = :permission
        WHERE NOT EXISTS (
          SELECT 1 FROM Profile_permissions pp
          WHERE pp.idProfile = pr.idProfile AND pp.idPermission = p.idPermission
        )
      `, { replacements: { permission, basedOn } });
    }
  },

  async down (queryInterface, Sequelize) {
    const { sequelize } = queryInterface;

    await sequelize.query(`
      DELETE FROM Profile_permissions
      WHERE idPermission IN (SELECT idPermission FROM Permissions WHERE section = 'users_sectors')
    `);
    await sequelize.query(`DELETE FROM Permissions WHERE section = 'users_sectors'`);
  }
};
