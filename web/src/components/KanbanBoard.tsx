import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Link } from 'react-router';
import { useMoveApplication } from '../lib/applications';
import { STATUSES } from '../lib/types';
import type { ApplicationListItem, ApplicationStatus } from '../lib/types';

const formatDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00`).toLocaleDateString('fr-CH');

const columnId = (status: ApplicationStatus) => `column:${status}`;

export function KanbanBoard({ applications }: { applications: ApplicationListItem[] }) {
  const move = useMoveApplication();
  const [activeId, setActiveId] = useState<number | null>(null);

  const sensors = useSensors(
    // Le glisser ne démarre qu'après 5 px : un simple clic ouvre toujours la carte
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    // Clavier : Tab jusqu'à une carte, Espace pour la prendre, flèches, Espace pour la poser
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const cardsOf = (status: ApplicationStatus) => applications.filter((a) => a.status === status);
  const activeCard = applications.find((a) => a.id === activeId);

  function handleDragStart(event: DragStartEvent) {
    setActiveId(Number(event.active.id));
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    if (!over) return;

    const card = applications.find((a) => a.id === active.id);
    if (!card) return;

    // On a lâché la carte soit sur une colonne (zone vide), soit sur une autre carte
    const overCard = typeof over.id === 'number' ? applications.find((a) => a.id === over.id) : undefined;
    const targetStatus = overCard
      ? overCard.status
      : (String(over.id).replace('column:', '') as ApplicationStatus);
    if (overCard?.id === card.id) return;

    const source = cardsOf(targetStatus); // colonne cible avant le déplacement
    const target = source.filter((a) => a.id !== card.id); // … sans la carte déplacée
    const sameColumn = card.status === targetStatus;

    let insertIndex: number;
    let sortOrder: number; // valeur envoyée à l'API (voir route /move)

    if (overCard) {
      // En descendant dans la même colonne, la carte se place APRÈS celle survolée
      const movingDown =
        sameColumn && source.indexOf(card) < source.findIndex((a) => a.id === overCard.id);
      const overIndex = target.findIndex((a) => a.id === overCard.id);
      insertIndex = movingDown ? overIndex + 1 : overIndex;
      sortOrder = movingDown ? overCard.sortOrder + 1 : overCard.sortOrder;
    } else {
      // Lâchée sur la zone vide d'une colonne : en bas
      insertIndex = target.length;
      sortOrder = target.length ? Math.max(...target.map((a) => a.sortOrder)) + 1 : 0;
    }

    if (sameColumn && source.indexOf(card) === insertIndex) return; // rien n'a bougé

    // Nouvel état du tableau, affiché immédiatement
    const newTarget = [...target];
    newTarget.splice(insertIndex, 0, { ...card, status: targetStatus });
    const optimistic = STATUSES.flatMap((s) =>
      s.value === targetStatus ? newTarget : cardsOf(s.value).filter((a) => a.id !== card.id),
    );

    move.mutate({ id: card.id, status: targetStatus, sortOrder, optimistic });
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
        {STATUSES.map((status) => (
          <Column key={status.value} status={status} cards={cardsOf(status.value)} />
        ))}
      </div>

      {/* Copie de la carte qui suit le curseur pendant le glisser */}
      <DragOverlay>
        {activeCard && <CardContent application={activeCard} className="rotate-2 shadow-lg" />}
      </DragOverlay>
    </DndContext>
  );
}

function Column({
  status,
  cards,
}: {
  status: (typeof STATUSES)[number];
  cards: ApplicationListItem[];
}) {
  const { setNodeRef, isOver } = useDroppable({ id: columnId(status.value) });

  return (
    <section
      ref={setNodeRef}
      className={`flex flex-col rounded-xl p-3 transition ${isOver ? 'bg-slate-200' : 'bg-slate-100'}`}
    >
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
        <span className={`h-2 w-2 rounded-full ${status.dot}`} />
        {status.label}
        <span className="ml-auto text-slate-400">{cards.length}</span>
      </h2>

      <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <ul className="min-h-16 flex-1 space-y-2">
          {cards.map((application) => (
            <SortableCard key={application.id} application={application} />
          ))}
          {cards.length === 0 && (
            <li className="rounded-lg border border-dashed border-slate-300 p-3 text-center text-xs text-slate-400">
              Déposer une carte ici
            </li>
          )}
        </ul>
      </SortableContext>
    </section>
  );
}

function SortableCard({ application }: { application: ApplicationListItem }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: application.id,
  });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? 'opacity-40' : ''}
      {...attributes}
      {...listeners}
    >
      <CardContent application={application} />
    </li>
  );
}

function CardContent({
  application,
  className = '',
}: {
  application: ApplicationListItem;
  className?: string;
}) {
  return (
    <div
      className={`cursor-grab rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200 active:cursor-grabbing ${className}`}
    >
      <Link
        to={`/applications/${application.id}`}
        className="font-medium hover:underline"
        onPointerDown={(e) => e.stopPropagation()}
      >
        {application.position}
      </Link>
      <p className="text-sm text-slate-600">{application.company.name}</p>
      {(application.appliedAt || application.followUpAt) && (
        <div className="mt-2 space-y-0.5 text-xs text-slate-400">
          {application.appliedAt && <p>Envoyée le {formatDate(application.appliedAt)}</p>}
          {application.followUpAt && <p>Relance le {formatDate(application.followUpAt)}</p>}
        </div>
      )}
    </div>
  );
}
