"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("documents", "reviewed_by_id", {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: true,
      references: { model: "users", key: "id" },
      onDelete: "SET NULL",
    });
    await queryInterface.addColumn("documents", "reviewed_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn("documents", "review_notes", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.addIndex("documents", ["reviewed_by_id", "reviewed_at"], {
      name: "documents_review_idx",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("documents", "documents_review_idx");
    await queryInterface.removeColumn("documents", "review_notes");
    await queryInterface.removeColumn("documents", "reviewed_at");
    await queryInterface.removeColumn("documents", "reviewed_by_id");
  },
};

