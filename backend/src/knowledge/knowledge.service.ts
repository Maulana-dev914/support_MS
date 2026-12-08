import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { KnowledgeStatus, UserRole } from "@prisma/client";
import { AuthenticatedUser } from "../auth/auth.types";
import { PrismaService } from "../prisma/prisma.service";
import { CreateKnowledgeDto, UpdateKnowledgeDto } from "./knowledge.dto";
@Injectable()
export class KnowledgeService {
  constructor(private readonly prisma: PrismaService) {}
  list(user: AuthenticatedUser) {
    return this.prisma.knowledgeArticle.findMany({
      where: user.role === UserRole.admin || user.role === UserRole.manager ? {} : { OR: [{ status: KnowledgeStatus.published }, { authorId: user.id }] },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
      select: { id: true, title: true, summary: true, category: true, body: true, status: true, authorId: true, publishedAt: true, createdAt: true, updatedAt: true },
      take: 200,
    });
  }
  async get(user: AuthenticatedUser, id: string) {
    const article = await this.prisma.knowledgeArticle.findUnique({ where: { id } });
    if (!article) throw new NotFoundException("Artigo não encontrado.");
    if (article.status !== KnowledgeStatus.published && user.role !== UserRole.admin && user.role !== UserRole.manager && article.authorId !== user.id) {
      throw new ForbiddenException("Este artigo ainda não está publicado.");
    }
    return article;
  }
  create(user: AuthenticatedUser, dto: CreateKnowledgeDto) {
    return this.prisma.knowledgeArticle.create({
      data: { title: dto.title.trim(), summary: dto.summary.trim(), body: dto.body.trim(), category: dto.category.trim(), authorId: user.id, status: KnowledgeStatus.draft },
    });
  }
  async update(user: AuthenticatedUser, id: string, dto: UpdateKnowledgeDto) {
    const existing = await this.prisma.knowledgeArticle.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("Artigo não encontrado.");
    const privileged = user.role === UserRole.admin || user.role === UserRole.manager;
    if (!privileged && (existing.authorId !== user.id || existing.status !== KnowledgeStatus.draft)) throw new ForbiddenException("Só pode editar os seus próprios rascunhos.");
    if (dto.status && !privileged) throw new ForbiddenException("Só o gestor ou administrador pode alterar o estado de publicação.");
    const status = dto.status;
    return this.prisma.knowledgeArticle.update({
      where: { id },
      data: {
        title: dto.title?.trim(), summary: dto.summary?.trim(), body: dto.body?.trim(), category: dto.category?.trim(),
        ...(status ? { status, publishedAt: status === KnowledgeStatus.published ? new Date() : null } : {}),
      },
    });
  }
}