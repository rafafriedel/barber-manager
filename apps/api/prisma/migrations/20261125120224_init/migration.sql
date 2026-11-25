-- CreateTable
CREATE TABLE `usuario` (
    `id_usuario` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(120) NOT NULL,
    `email` VARCHAR(120) NOT NULL,
    `senha` VARCHAR(255) NOT NULL,
    `telefone` VARCHAR(20) NOT NULL,
    `tipo` ENUM('ADMINISTRADOR', 'BARBEIRO', 'CLIENTE') NOT NULL,
    `ativo` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `usuario_email_key`(`email`),
    PRIMARY KEY (`id_usuario`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `barbeiro` (
    `id_barbeiro` INTEGER NOT NULL,
    `especialidades` VARCHAR(200) NOT NULL,
    `comissao_percentual` DECIMAL(5, 2) NOT NULL,

    PRIMARY KEY (`id_barbeiro`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `horario_trabalho` (
    `id_horario` INTEGER NOT NULL AUTO_INCREMENT,
    `id_barbeiro` INTEGER NOT NULL,
    `dia_semana` INTEGER NOT NULL,
    `hora_inicio` TIME(0) NOT NULL,
    `hora_fim` TIME(0) NOT NULL,

    INDEX `horario_trabalho_id_barbeiro_dia_semana_idx`(`id_barbeiro`, `dia_semana`),
    PRIMARY KEY (`id_horario`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `servico` (
    `id_servico` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(100) NOT NULL,
    `duracao_minutos` INTEGER NOT NULL,
    `preco` DECIMAL(8, 2) NOT NULL,
    `ativo` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id_servico`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `agendamento` (
    `id_agendamento` INTEGER NOT NULL AUTO_INCREMENT,
    `data` DATE NOT NULL,
    `hora_inicio` TIME(0) NOT NULL,
    `hora_fim` TIME(0) NOT NULL,
    `id_cliente` INTEGER NOT NULL,
    `id_barbeiro` INTEGER NOT NULL,
    `id_servico` INTEGER NOT NULL,
    `valor` DECIMAL(8, 2) NOT NULL,
    `status` ENUM('PENDENTE', 'CONFIRMADO', 'CONCLUIDO', 'CANCELADO') NOT NULL,

    INDEX `agendamento_id_barbeiro_data_idx`(`id_barbeiro`, `data`),
    INDEX `agendamento_id_cliente_idx`(`id_cliente`),
    PRIMARY KEY (`id_agendamento`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `fila_espera` (
    `id_fila` INTEGER NOT NULL AUTO_INCREMENT,
    `id_cliente` INTEGER NOT NULL,
    `hora_chegada` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `status` ENUM('AGUARDANDO', 'EM_ATENDIMENTO', 'ATENDIDO', 'DESISTIU') NOT NULL,
    `id_servico` INTEGER NOT NULL,
    `id_barbeiro` INTEGER NULL,

    INDEX `fila_espera_status_hora_chegada_idx`(`status`, `hora_chegada`),
    PRIMARY KEY (`id_fila`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `barbeiro` ADD CONSTRAINT `barbeiro_id_barbeiro_fkey` FOREIGN KEY (`id_barbeiro`) REFERENCES `usuario`(`id_usuario`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `horario_trabalho` ADD CONSTRAINT `horario_trabalho_id_barbeiro_fkey` FOREIGN KEY (`id_barbeiro`) REFERENCES `barbeiro`(`id_barbeiro`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `agendamento` ADD CONSTRAINT `agendamento_id_cliente_fkey` FOREIGN KEY (`id_cliente`) REFERENCES `usuario`(`id_usuario`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `agendamento` ADD CONSTRAINT `agendamento_id_barbeiro_fkey` FOREIGN KEY (`id_barbeiro`) REFERENCES `barbeiro`(`id_barbeiro`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `agendamento` ADD CONSTRAINT `agendamento_id_servico_fkey` FOREIGN KEY (`id_servico`) REFERENCES `servico`(`id_servico`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `fila_espera` ADD CONSTRAINT `fila_espera_id_cliente_fkey` FOREIGN KEY (`id_cliente`) REFERENCES `usuario`(`id_usuario`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `fila_espera` ADD CONSTRAINT `fila_espera_id_servico_fkey` FOREIGN KEY (`id_servico`) REFERENCES `servico`(`id_servico`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `fila_espera` ADD CONSTRAINT `fila_espera_id_barbeiro_fkey` FOREIGN KEY (`id_barbeiro`) REFERENCES `barbeiro`(`id_barbeiro`) ON DELETE SET NULL ON UPDATE CASCADE;
