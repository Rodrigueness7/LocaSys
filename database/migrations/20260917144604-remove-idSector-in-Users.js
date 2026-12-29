'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    // Copia o setor atual de cada usuário antes de remover a coluna.
    // Se a cópia falhar, a migração para aqui e nada é apagado.
    await queryInterface.sequelize.query(`
      INSERT INTO users_sectors (idUser, idSector, createdAt, updatedAt)
      SELECT u.idUser, u.idSector, NOW(), NOW()
      FROM Users u
      WHERE u.idSector IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM users_sectors us WHERE us.idUser = u.idUser AND us.idSector = u.idSector
        )
    `);

    await queryInterface.removeColumn('Users', 'idSector');
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.addColumn('Users', 'idSector', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'Sectors',
        key: 'idSector'
      }
    });

    // A coluna guarda um setor só: volta o primeiro de cada usuário
    await queryInterface.sequelize.query(`
      UPDATE Users u
      SET u.idSector = (
        SELECT us.idSector FROM users_sectors us WHERE us.idUser = u.idUser ORDER BY us.idUserSector LIMIT 1
      )
    `);
  }
};
