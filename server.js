const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();

// Configuração de onde salvar os arquivos
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/'); // Certifique-se de criar esta pasta manualmente
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

// Servir a pasta de uploads publicamente para o React ver as fotos
app.use('/uploads', express.static('uploads'));

app.use(express.json());
app.use(cors());

// Configuração da conexão
const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'imoveis',
    password: 'ca240624',
    port: 5432,
});

// --- USUARIOS ---

// CREATE - Criar Usuário
app.post('/usuarios', async (req, res) => {
    const { nome, email, senha, nivel } = req.body;
    try {
        const query = `
            INSERT INTO usuarios (nome, email, senha, nivel) 
            VALUES ($1, $2, $3, $4) RETURNING id, nome, email, nivel
        `;
        const valores = [nome, email, senha, nivel];
        const resultado = await pool.query(query, valores);
        
        res.status(201).json(resultado.rows[0]);
    } catch (err) {
        if (err.code === '23505') { // Erro de email duplicado no Postgres
            return res.status(400).json({ error: 'Este e-mail já está cadastrado.' });
        }
        res.status(500).json({ error: err.message });
    }
});

// READ - Listar todos os usuários (sem mostrar a senha por segurança)
app.get('/usuarios', async (req, res) => {
    try {
        const resultado = await pool.query('SELECT id, nome, email, nivel FROM usuarios ORDER BY id ASC');
        res.json(resultado.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// READ - Buscar um usuário específico pelo ID
app.get('/usuarios/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const resultado = await pool.query('SELECT id, nome, email, nivel FROM usuarios WHERE id = $1', [id]);
        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: 'Usuário não encontrado.' });
        }
        res.json(resultado.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// UPDATE - Atualizar dados do usuário
app.put('/usuarios/:id', async (req, res) => {
    const { id } = req.params;
    const { nome, email, senha, nivel } = req.body;
    try {
        const query = `
            UPDATE usuarios 
            SET nome = $1, email = $2, senha = $3, nivel = $4 
            WHERE id = $5 RETURNING id, nome, email, nivel
        `;
        const resultado = await pool.query(query, [nome, email, senha, nivel, id]);
        
        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: 'Usuário não encontrado.' });
        }
        res.json(resultado.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE - Remover usuário
app.delete('/usuarios/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const resultado = await pool.query('DELETE FROM usuarios WHERE id = $1', [id]);
        if (resultado.rowCount === 0) {
            return res.status(404).json({ error: 'Usuário não encontrado.' });
        }
        res.json({ message: 'Usuário removido com sucesso!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Rota de Login
app.post('/login', async (req, res) => {
    const { email, senha } = req.body;
    try {
        const usuario = await pool.query(
            'SELECT id, nome, email, nivel FROM usuarios WHERE email = $1 AND senha = $2',
            [email, senha]
        );

        if (usuario.rows.length > 0) {
            res.json(usuario.rows[0]); // Retorna o usuário e o nível
        } else {
            res.status(401).json({ error: "E-mail ou senha incorretos" });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- PESSOAS ---

// CREATE - Criar Pessoa
app.post('/pessoas', async (req, res) => {
    const { cpf, nome, rua, numero, bairro, cep, complemento, idusuarios } = req.body;
    try {
        const query = `
            INSERT INTO pessoas (cpf, nome, rua, numero, bairro, cep, complemento, idusuarios) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING cpf, nome, rua, numero, bairro, cep, complemento, idusuarios
        `;
        const valores = [cpf, nome, rua, numero, bairro, cep, complemento, idusuarios];
        const resultado = await pool.query(query, valores);
        
        res.status(201).json(resultado.rows[0]);
    } catch (err) {
        if (err.code === '23505') { // Erro de email duplicado no Postgres
            return res.status(400).json({ error: 'Pessoa já cadastrada!' });
        }
        res.status(500).json({ error: err.message });
    }
});

// READ - Listar todas as pessoas
app.get('/pessoas', async (req, res) => {
    try {
        const resultado = await pool.query('SELECT cpf, nome, rua, numero, bairro, cep, complemento, idusuarios FROM pessoas ORDER BY nome ASC');
        res.json(resultado.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// READ - Buscar uma pessoa pelo cpf
app.get('/pessoas/:cpf', async (req, res) => {
    const { cpf } = req.params;
    try {
        const resultado = await pool.query('SELECT * FROM pessoas WHERE cpf = $1', [cpf]);
        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: 'Cpf não encontrado.' });
        }
        res.json(resultado.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// UPDATE - Atualizar dados da pessoa
app.put('/pessoas/:cpf', async (req, res) => {
    const { cpf } = req.params;
    const { nome, rua, numero, bairro, cep, complemento, idusuarios } = req.body;
    try {
        const query = `
            UPDATE pessoas 
            SET nome = $1, rua = $2, numero = $3, bairro = $4, cep = $5, complemento = $6, idusuarios = $7 
            WHERE cpf = $8 RETURNING id, nome, email, nivel
        `;
        const resultado = await pool.query(query, [ nome, rua, numero, bairro, cep, complemento, idusuarios,cpf]);
        
        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: 'Pessoa não encontrado.' });
        }
        res.json(resultado.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE - Remover pessoa
app.delete('/pessoas/:cpf', async (req, res) => {
    const { cpf } = req.params;
    try {
        const resultado = await pool.query('DELETE FROM pessoas WHERE cpf = $1', [cpf]);
        if (resultado.rowCount === 0) {
            return res.status(404).json({ error: 'Pessoa não encontrado.' });
        }
        res.json({ message: 'Pessoa removida com sucesso!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- imoveis ---

// Rota de Cadastro de Imóvel com Upload
const upload = multer({ dest: 'uploads/temp/' });

app.post('/imoveis', upload.fields([
    { name: 'documentos', maxCount: 1 }, 
    { name: 'fotos', maxCount: 10 }
]), async (req, res) => {
    const { tipo, rua, numero, bairro, cidade, cep, complemento, latitude, longitude, idPessoas } = req.body;

    try {
        // 1. Inserir no banco para pegar o ID
        const query = `
            INSERT INTO imoveis (tipo, rua, numero, bairro, cidade, cep, complemento, latitude, longitude, idPessoas) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id
        `;
        const resultado = await pool.query(query, [tipo, rua, numero, bairro, cidade, cep, complemento, latitude, longitude, idPessoas]);
        const imovelId = resultado.rows[0].id;

        // 2. Criar a pasta específica para o ID do imóvel
        const pastaImovel = path.join('uploads', imovelId.toString());
        if (!fs.existsSync(pastaImovel)) {
            fs.mkdirSync(pastaImovel, { recursive: true });
        }

        // 3. Mover Documento
        let docPathFinal = null;
        if (req.files['documentos']) {
            const arquivo = req.files['documentos'][0];
            docPathFinal = path.join(pastaImovel, 'documento-' + arquivo.originalname);
            fs.renameSync(arquivo.path, docPathFinal);
        }

        // 4. Mover Fotos
        let fotosPaths = [];
        if (req.files['fotos']) {
            req.files['fotos'].forEach((arquivo, index) => {
                const fotoPathFinal = path.join(pastaImovel, `foto-${index}-${arquivo.originalname}`);
                fs.renameSync(arquivo.path, fotoPathFinal);
                fotosPaths.push(fotoPathFinal);
            });
        }

        // 5. Atualizar o registro com os caminhos finais
        await pool.query(
            'UPDATE imoveis SET documentos = $1, fotos = $2 WHERE id = $3',
            [docPathFinal, fotosPaths.join(','), imovelId]
        );

        res.status(201).json({ message: "Imóvel e arquivos salvos!", id: imovelId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Erro ao processar imóvel." });
    }
});

// READ - Listar todas os imoveis
app.get('/imoveis', async (req, res) => {
    try {
        const resultado = await pool.query('SELECT * FROM imoveis ORDER BY id ASC');
        res.json(resultado.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// READ - Buscar uma imovel pelo id
app.get('/imoveis/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const resultado = await pool.query('SELECT * FROM imoveis WHERE id = $1', [id]);
        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: 'Imóvel não encontrado.' });
        }
        res.json(resultado.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// UPDATE - Atualizar dados do imovel
app.put('/imoveis/:id', async (req, res) => {
    const { id } = req.params;
    const { tipo, rua, numero, bairro, cidade, cep, complemento, documentos, latitude, longitude, fotos, idPessoas } = req.body;
    try {
        const query = `
            UPDATE imoveis 
            SET tipo = $1, rua = $2, numero = $3, bairro = $4, cidade = $5, cep = $6, complemento = $7, documentos = $8, latitude = $9, longitude = $10, fotos = $11, idPessoas = $12 
            WHERE id = $13 RETURNING *
        `;
        const resultado = await pool.query(query, [ tipo, rua, numero, bairro, cidade, cep, complemento, documentos, latitude, longitude, fotos, idPessoas, id]);
        
        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: 'Imovel não encontrado.' });
        }
        res.json(resultado.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE - Remover imovel
app.delete('/imoveis/:id', async (req, res) => {
    const { id } = req.params;

    try {
        // 1. Primeiro, buscamos os dados do imóvel para confirmar se ele existe
        const buscaImovel = await pool.query('SELECT * FROM imoveis WHERE id = $1', [id]);
        
        if (buscaImovel.rows.length === 0) {
            return res.status(404).json({ error: 'Imóvel não encontrado.' });
        }

        // 2. Definimos o caminho da pasta do imóvel (uploads/ID)
        // Certifique-se de que o caminho bate com a estrutura usada no Create
        const pastaImovel = path.join(__dirname, 'uploads', id.toString());

        // 3. Removemos o registro do Banco de Dados
        // Fazemos isso antes ou depois, dependendo da sua estratégia de erro. 
        // Aqui, removemos do banco primeiro.
        await pool.query('DELETE FROM imoveis WHERE id = $1', [id]);

        // 4. Removemos a pasta e todos os arquivos físicos
        if (fs.existsSync(pastaImovel)) {
            // recursive: true garante que apague a pasta mesmo que tenha arquivos dentro
            // force: true evita erros caso a pasta já tenha sido apagada manualmente
            fs.rmSync(pastaImovel, { recursive: true, force: true });
            console.log(`Pasta do imóvel ${id} excluída com sucesso.`);
        }

        res.json({ message: 'Imóvel e arquivos físicos removidos com sucesso!' });

    } catch (err) {
        console.error('Erro ao deletar:', err.message);
        res.status(500).json({ error: 'Erro interno ao tentar excluir o imóvel.' });
    }
});


const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Servidor de usuários rodando em http://localhost:${PORT}`);
});