<?php

use App\Series;

it('applies game-system ops to series state', function () {
    $state = ['mc' => ['level' => 1, 'stats' => ['str' => 3]], 'inventory' => [], 'quests' => []];
    foreach ([
        ['op' => 'level_up', 'label' => 'Level 2', 'value' => null],
        ['op' => 'stat', 'label' => 'STR +2', 'value' => null],
        ['op' => 'stat', 'label' => 'AGI', 'value' => 7],
        ['op' => 'skill_add', 'label' => 'Skill: Iron Skin', 'value' => null],
        ['op' => 'skill_add', 'label' => 'Iron Skin', 'value' => null],
        ['op' => 'item_add', 'label' => 'Item: Rusted Sword', 'value' => null],
        ['op' => 'quest_start', 'label' => 'Quest: Clear Floor 1', 'value' => null],
        ['op' => 'quest_done', 'label' => 'Clear Floor 1', 'value' => null],
    ] as $op) {
        $state = Series::reduce($state, $op);
    }

    expect($state['mc'])->toMatchArray(['level' => 2, 'stats' => ['str' => 5, 'agi' => 7], 'skills' => ['Iron Skin']])
        ->and($state['inventory'])->toBe(['Rusted Sword'])
        ->and($state['quests'])->toBe(['Clear Floor 1' => 'done']);

    $state = Series::reduce($state, ['op' => 'regress', 'label' => 'Back to day one', 'value' => null]);
    expect($state['mc'])->toMatchArray(['level' => 1, 'stats' => ['str' => 1, 'agi' => 1], 'skills' => ['Iron Skin'], 'regressions' => 1]);
});
