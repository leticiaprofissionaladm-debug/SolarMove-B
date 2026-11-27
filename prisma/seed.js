"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt = __importStar(require("bcrypt"));
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('Iniciando seed do Solar Move...');
    const adminEmail = process.env.SEED_ADMIN_EMAIL;
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    if (!adminEmail || !adminPassword) {
        throw new Error('Configure SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD no .env');
    }
    if (adminPassword.length < 12) {
        throw new Error('A senha do administrador deve ter pelo menos 12 caracteres.');
    }
    const hashedPassword = await bcrypt.hash(adminPassword, 12);
    await prisma.user.upsert({
        where: { email: adminEmail },
        update: {
            name: 'Administrador Solar Move',
            role: client_1.UserRole.ADMIN,
            active: true,
        },
        create: {
            name: 'Administrador Solar Move',
            email: adminEmail,
            password: hashedPassword,
            role: client_1.UserRole.ADMIN,
            active: true,
        },
    });
    console.log('Administrador criado ou atualizado.');
    const categoriesData = [
        { name: 'Camisetas', slug: 'camisetas' },
        { name: 'Calças', slug: 'calcas' },
        { name: 'Conjuntos', slug: 'conjuntos' },
        { name: 'Moda Fitness', slug: 'moda-fitness' },
        { name: 'Acessórios', slug: 'acessorios' },
    ];
    const categories = {};
    for (const category of categoriesData) {
        const saved = await prisma.category.upsert({
            where: { slug: category.slug },
            update: {
                name: category.name,
                active: true,
            },
            create: {
                ...category,
                active: true,
            },
        });
        categories[category.slug] = saved.id;
    }
    console.log('Categorias cadastradas.');
    const products = [
        {
            name: 'Camiseta Essential',
            slug: 'camiseta-essential',
            description: 'Camiseta versátil com modelagem confortável para o dia a dia.',
            price: '79.90',
            featured: true,
            category: 'camisetas',
            colors: [
                { name: 'Preto', hex: '#171717' },
                { name: 'Branco', hex: '#FFFFFF' },
            ],
            sizes: ['P', 'M', 'G', 'GG'],
            quantity: 15,
        },
        {
            name: 'Camiseta Oversized',
            slug: 'camiseta-oversized',
            description: 'Camiseta oversized com caimento moderno e confortável.',
            price: '99.90',
            featured: true,
            category: 'camisetas',
            colors: [
                { name: 'Preto', hex: '#171717' },
                { name: 'Cinza', hex: '#808080' },
            ],
            sizes: ['P', 'M', 'G', 'GG'],
            quantity: 12,
        },
        {
            name: 'Calça Cargo Urban',
            slug: 'calca-cargo-urban',
            description: 'Calça cargo com estilo urbano e bolsos funcionais.',
            price: '159.90',
            featured: true,
            category: 'calcas',
            colors: [
                { name: 'Preto', hex: '#171717' },
                { name: 'Verde Militar', hex: '#596B45' },
            ],
            sizes: ['38', '40', '42', '44'],
            quantity: 10,
        },
        {
            name: 'Conjunto Casual',
            slug: 'conjunto-casual',
            description: 'Conjunto casual pensado para unir praticidade e estilo.',
            price: '189.90',
            featured: false,
            category: 'conjuntos',
            colors: [
                { name: 'Bege', hex: '#D8C3A5' },
                { name: 'Preto', hex: '#171717' },
            ],
            sizes: ['P', 'M', 'G'],
            quantity: 8,
        },
        {
            name: 'Legging Performance',
            slug: 'legging-performance',
            description: 'Legging fitness confortável para atividades físicas.',
            price: '119.90',
            featured: true,
            category: 'moda-fitness',
            colors: [
                { name: 'Preto', hex: '#171717' },
                { name: 'Rosa', hex: '#D98CA3' },
            ],
            sizes: ['P', 'M', 'G', 'GG'],
            quantity: 15,
        },
        {
            name: 'Top Fitness Move',
            slug: 'top-fitness-move',
            description: 'Top fitness com design moderno para treinos e atividades.',
            price: '89.90',
            featured: false,
            category: 'moda-fitness',
            colors: [
                { name: 'Preto', hex: '#171717' },
                { name: 'Rosa', hex: '#D98CA3' },
            ],
            sizes: ['P', 'M', 'G'],
            quantity: 12,
        },
        {
            name: 'Boné Urban',
            slug: 'bone-urban',
            description: 'Boné casual para complementar produções urbanas.',
            price: '69.90',
            featured: false,
            category: 'acessorios',
            colors: [
                { name: 'Preto', hex: '#171717' },
                { name: 'Bege', hex: '#D8C3A5' },
            ],
            sizes: ['Único'],
            quantity: 20,
        },
    ];
    for (const product of products) {
        const savedProduct = await prisma.product.upsert({
            where: { slug: product.slug },
            update: {
                name: product.name,
                description: product.description,
                price: new client_1.Prisma.Decimal(product.price),
                featured: product.featured,
                active: true,
                categoryId: categories[product.category],
            },
            create: {
                name: product.name,
                slug: product.slug,
                description: product.description,
                price: new client_1.Prisma.Decimal(product.price),
                featured: product.featured,
                active: true,
                categoryId: categories[product.category],
            },
        });
        for (const color of product.colors) {
            await prisma.productColor.upsert({
                where: {
                    productId_name: {
                        productId: savedProduct.id,
                        name: color.name,
                    },
                },
                update: {
                    hex: color.hex,
                },
                create: {
                    productId: savedProduct.id,
                    name: color.name,
                    hex: color.hex,
                },
            });
            for (const size of product.sizes) {
                await prisma.inventory.upsert({
                    where: {
                        productId_color_size: {
                            productId: savedProduct.id,
                            color: color.name,
                            size,
                        },
                    },
                    update: {},
                    create: {
                        productId: savedProduct.id,
                        color: color.name,
                        size,
                        quantity: product.quantity,
                    },
                });
            }
        }
        console.log(`Produto cadastrado: ${product.name}`);
    }
    console.log('-----------------------------------');
    console.log('SEED DO SOLAR MOVE CONCLUÍDO!');
    console.log(`Administrador: ${adminEmail}`);
    console.log(`Categorias: ${categoriesData.length}`);
    console.log(`Produtos: ${products.length}`);
    console.log('-----------------------------------');
}
main()
    .catch((error) => {
    console.error('Erro ao executar seed:', error);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map