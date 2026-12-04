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
import { FollowUpBadge } from './FollowUpBadge';
import { useMoveApplication } from '../lib/applications';
import { formatDate } from '../lib/dates';
import { STATUSES } from '../lib/types';
import type { ApplicationListItem, ApplicationStatus } from '../lib/types';

const columnId = (status: ApplicationStatus) => `column:${status}`;

export function KanbanBoard({
  applications,
  dragDisabled = false,
}: {
  applications: ApplicationListItem[];
  // Pendant une recherche, seule une partie des cartes est affichée : on désactive
  // le glisser-déposer pour ne pas calculer les positions sur une liste incomplète.
  dragDisabled?: boolean;
}) {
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
          <Column
            key={status.value}
            status={status}
            cards={cardsOf(status.value)}
            dragDisabled={dragDisabled}
          />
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
  dragDisabled,
}: {
  status: (typeof STATUSES)[number];
  cards: ApplicationListItem[];
  dragDisabled: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: columnId(status.value), disabled: dragDisabled });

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
            <SortableCard key={application.id} application={application} disabled={dragDisabled} />
          ))}
          {cards.length === 0 && (
            <li className="rounded-lg border border-dashed border-slate-300 p-3 text-center text-xs text-slate-400">
              {dragDisabled ? 'Aucun résultat' : 'Déposer une carte ici'}
            </li>
          )}
        </ul>
      </SortableContext>
    </section>
  );
}

function SortableCard({
  application,
  disabled,
}: {
  application: ApplicationListItem;
  disabled: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: application.id,
    disabled,
  });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? 'opacity-40' : ''}
      {...attributes}
      {...listeners}
    >
      <CardContent application={application} draggable={!disabled} />
    </li>
  );
}

function CardContent({
  application,
  draggable = true,
  className = '',
}: {
  application: ApplicationListItem;
  draggable?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200 ${
        draggable ? 'cursor-grab active:cursor-grabbing' : ''
      } ${className}`}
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
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
          {application.appliedAt && (
            <span className="text-xs text-slate-400">Envoyée le {formatDate(application.appliedAt)}</span>
          )}
          <FollowUpBadge application={application} />
        </div>
      )}
    </div>
  );
}
