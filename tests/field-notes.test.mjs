import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fieldNote, fieldNotes } from '../dist/modules/field-notes.js';
import { fieldNotesES } from '../dist/modules/field-notes-es.js';
import { moments } from '../dist/modules/signatures.js';
import { profiles, priorityScenes } from '../dist/modules/cozy-profiles.js';

const roster = JSON.parse(readFileSync(new URL('../public/art/species.json', import.meta.url), 'utf8'));

test('Every visitor, including extraordinary visits, has its own compact plain-text field note', () => {
    for (const notes of [fieldNotes, fieldNotesES]) {
        assert.deepEqual(new Set(Object.keys(notes).map(Number)), new Set(roster.map(s => s.id)));
        assert.equal(new Set(Object.values(notes)).size, roster.length);
        for (const { id, name } of roster) {
            const note = notes[id];
            assert.ok(note.includes(name), name + ' should be identifiable in its own entry');
            assert.ok(note.length <= 220, name + ' has too much text for the small resident card');
            assert.doesNotMatch(note, /[<>\n]|https?:\/\//);
        }
    }
});

test('English is the default and every Spanish note preserves the same named species', () => {
    for (const { id, name } of roster) {
        const english = fieldNote(id);
        const spanish = fieldNote(id, 'es');
        assert.equal(english, fieldNote(id, 'en'));
        assert.equal(english, fieldNotes[id]);
        assert.equal(spanish, fieldNotesES[id]);
        assert.notEqual(english, spanish);
        const namedSpecies = text => roster.filter(s => text.includes(s.name)).map(s => s.id);
        assert.deepEqual(namedSpecies(spanish), namedSpecies(english), name);
    }
    assert.equal(fieldNote(-1), undefined);
    assert.equal(fieldNote(-1, 'es'), undefined);
});

test('Every named neighbor shares a shipped signature scene or a compatible species profile with the subject', () => {
    function sharesScene(id, other) {
        return profiles[id]?.[3].includes(other) || profiles[other]?.[3].includes(id)
            || Object.values(priorityScenes).some(scene => scene.ids.includes(id) && scene.ids.includes(other))
            || Object.values(moments).some(scene =>
                scene.leads.includes(id) && scene.partners?.includes(other) ||
                scene.leads.includes(other) && scene.partners?.includes(id));
    }
    for (const { id, name } of roster) {
        const note = fieldNotes[id];
        for (const neighbor of roster) {
            if (id === neighbor.id || !note.includes(neighbor.name)) continue;
            assert.ok(sharesScene(id, neighbor.id), name + ' names an unsupported neighbor, ' + neighbor.name);
        }
    }
});
